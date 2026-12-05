const express = require('express');
const { authMiddleware } = require('../authMiddleware.js');
const { Projects } = require('../db/projects.entity');
const { myDataSource } = require('../db/app-data-source');

const router = express.Router();

router.get('/projects', authMiddleware, async (req, res) => {
        try {
            const projects = await myDataSource.getRepository(Projects).find({
                where: { userId: req.user.id }
            });
            res.json(projects);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.post('/projects', authMiddleware, async (req, res) => {
        try {
            const projectRepository = myDataSource.getRepository(Projects);
            const { title, description, status, due, progress,selectedClientId } = req.body;
            const newProject = projectRepository.create({
                title,
                description,
                status,
                due,
                progress,
                client:  selectedClientId ? { id: Number(selectedClientId) } : null,
                userId: req.user.id
            });
            const savedProject = await projectRepository.save(newProject);
            res.status(201).json({ savedProject });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.delete('/projects/:id', authMiddleware, async (req, res) => {
        try {
            const projectRepository = myDataSource.getRepository(Projects);
            const project = await projectRepository.findOne({
                where: { id: Number(req.params.id), userId: req.user.id }
            });
            if (!project) return res.status(404).json({ error: "Project not found" });
            await projectRepository.remove(project);
            res.json({ deletedProject: project });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.patch('/projects/:id', authMiddleware, async (req, res) => {
        try {
            const projectRepository = myDataSource.getRepository(Projects);
            const project = await projectRepository.findOne({
                where: { id: Number(req.params.id), userId: req.user.id }
            });
            if (!project) return res.status(404).json({ error: "Project not found" });
            const { title, description, status, due, progress,client } = req.body;
            project.title = title;
            project.description = description;
            project.status = status;
            project.due = due;
            project.progress = progress;
            project.client = client
            res.json(await projectRepository.save(project));
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

module.exports = router;
