const express = require('express');
const { authMiddleware } = require('../authMiddleware.js');
const { Client } = require('../db/clients.entity');
const { Projects } = require('../db/projects.entity');
const { Tasks } = require('../db/tasks.entity');
const { myDataSource } = require('../db/app-data-source');

const router = express.Router();

router.get('/tasks', authMiddleware, async (req, res) => {
        try {
            const tasks = await myDataSource.getRepository(Tasks).find({
                where: { userId: req.user.id },
                relations: { project: true, client: true },
                order: { id: 'DESC' }
            });
            res.json(tasks);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.post('/tasks', authMiddleware, async (req, res) => {
        try {
            const { title, description, status, priority, due, assignee, projectId, clientId } = req.body;
            if (!String(title || '').trim()) {
                return res.status(400).json({ error: "Task title is required" });
            }

            let project = null;
            if (projectId) {
                project = await myDataSource.getRepository(Projects).findOne({
                    where: { id: Number(projectId), userId: req.user.id }
                });
                if (!project) return res.status(400).json({ error: "Project not found" });
            }

            let client = null;
            if (clientId) {
                client = await myDataSource.getRepository(Client).findOne({
                    where: { id: Number(clientId), userId: req.user.id }
                });
                if (!client) return res.status(400).json({ error: "Client not found" });
            }

            const taskRepository = myDataSource.getRepository(Tasks);
            const task = taskRepository.create({
                title: String(title).trim(), description: description || null,
                status: status || "To do", priority: priority || "Medium",
                due: due || "", assignee: assignee || "", project, client,
                userId: req.user.id
            });
            const saved = await taskRepository.save(task);
            const result = await taskRepository.findOne({
                where: { id: saved.id, userId: req.user.id }, relations: { project: true, client: true }
            });
            res.status(201).json(result);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.patch('/tasks/:id', authMiddleware, async (req, res) => {
        try {
            const taskRepository = myDataSource.getRepository(Tasks);
            const task = await taskRepository.findOne({
                where: { id: Number(req.params.id), userId: req.user.id },
                relations: { project: true, client: true }
            });
            if (!task) return res.status(404).json({ error: "Task not found" });

            const { title, description, status, priority, due, assignee, projectId, clientId } = req.body;
            if (title !== undefined) {
                if (!String(title).trim()) return res.status(400).json({ error: "Task title is required" });
                task.title = String(title).trim();
            }
            if (description !== undefined) task.description = description || null;
            if (status !== undefined) task.status = status;
            if (priority !== undefined) task.priority = priority;
            if (due !== undefined) task.due = due || "";
            if (assignee !== undefined) task.assignee = assignee || "";
            if (clientId !== undefined) {
                if (!clientId) {
                    task.client = null;
                } else {
                    const client = await myDataSource.getRepository(Client).findOne({
                        where: { id: Number(clientId), userId: req.user.id }
                    });
                    if (!client) return res.status(400).json({ error: "Client not found" });
                    task.client = client;
                }
            }
            if (projectId !== undefined) {
                if (!projectId) {
                    task.project = null;
                } else {
                    const project = await myDataSource.getRepository(Projects).findOne({
                        where: { id: Number(projectId), userId: req.user.id }
                    });
                    if (!project) return res.status(400).json({ error: "Project not found" });
                    task.project = project;
                }
            }

            await taskRepository.save(task);
            const updated = await taskRepository.findOne({
                where: { id: task.id, userId: req.user.id }, relations: { project: true, client: true }
            });
            res.json(updated);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.delete('/tasks/:id', authMiddleware, async (req, res) => {
        try {
            const taskRepository = myDataSource.getRepository(Tasks);
            const task = await taskRepository.findOne({
                where: { id: Number(req.params.id), userId: req.user.id }
            });
            if (!task) return res.status(404).json({ error: "Task not found" });
            await taskRepository.remove(task);
            res.json({ deletedTask: task });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

module.exports = router;
