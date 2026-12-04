import cors from 'cors';
require("reflect-metadata");
import { authMiddleware } from './authMiddleware.js'
import { secretKey } from './config.js';
const express = require("express");
const { User } = require("./db/user.entity");
const { Client } = require("./db/clients.entity");
const { Projects } = require("./db/projects.entity");
const { Tasks } = require("./db/tasks.entity");
const { myDataSource } = require("./db/app-data-source");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");



async function bootstrap() {


    try {
        await myDataSource.initialize();
        console.log("Data Source has been initialized!");
    } catch (error) {
        console.error("Error during Data Source initialization:", error);
        return;
    }

    const app = express();

    app.use(express.json());
    app.use(express.static(__dirname));
    app.use(cors({
        origin: 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true,
    }));


    app.get("/users", async function (req, res) {
        try {
            const users = await myDataSource.getRepository(User).find();

            res.json(users);
        } catch (error) {
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });


    app.get("/users/:id", async function (req, res) {
        try {
            const user = await myDataSource.getRepository(User).findOneBy({
                id: Number(req.params.id)
            });

            if (!user) {
                return res.status(404).json({ error: "Пользователь не найден" });
            }

            res.json(user);
        } catch (error) {
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });


    app.post("/register", async function (req, res) {
        try {
            const userRepository = myDataSource.getRepository(User);

            const { username, email, password } = req.body;

            const normalizedEmail = email ? String(email).trim().toLowerCase() : null;
            if (normalizedEmail) {
                const existingEmail = await userRepository.findOneBy({ email: normalizedEmail });
                if (existingEmail) {
                    return res.status(409).json({ error: "Эта почта уже зарегистрирована" });
                }
            }

            const passwordHash = await bcrypt.hash(password, 10);

            const newUser = userRepository.create({
                username: username,
                email: normalizedEmail,
                password: passwordHash
            });

            const savedUser = await userRepository.save(newUser);

            res.status(201).json({ username: savedUser.username });


        } catch (error) {
            console.error(error);

            res.status(500).json({
                error: "Ошибка сервера"
            });
        }
    });


    app.post("/login", async function (req, res) {
        try {
            const userRepository = myDataSource.getRepository(User);

            const { username, email, password } = req.body;
            const normalizedEmail = String(email || "").trim().toLowerCase();
            const user = await userRepository.findOneBy({ username });

            if (!user) {
                return res.status(401).json({
                    error: "Неверный логин или пароль"
                });
            }

            const isPwd = await bcrypt.compare(password, user.password);

            if (!isPwd) {
                return res.status(401).json({
                    error: "Неверный логин или пароль"
                });
            }

            if (user.email && user.email.toLowerCase() !== normalizedEmail) {
                return res.status(401).json({
                    error: "Почта не совпадает с аккаунтом"
                });
            }

            const token = jwt.sign(
                {
                    id: user.id,
                    username: user.username
                },
                secretKey,
                {
                    expiresIn: "1d"
                }
            );

            res.json({ token, username: user.username, email: user.email });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                error: "Ошибка сервера"
            });
        }
    });
    app.post('/clients', authMiddleware, async function (req, res) {
        try {
            const clientRepository = myDataSource.getRepository(Client);
            const { name, company, email } = req.body;

            const newClient = clientRepository.create({
                name,
                company,
                email,
                userId: req.user.id
            });
            const savedClient = await clientRepository.save(newClient);
            res.json({ savedClient });
        } catch (error) {
            console.error(error);
            res.status(500).json({
                error: "Ошибка сервера"
            });
        }

    })
    app.delete('/clients/:id', authMiddleware, async function (req, res) {
        try {

            const clientRepository = myDataSource.getRepository(Client);
            const deletedClient = await clientRepository.findOne({
                where: { id: Number(req.params.id), userId: req.user.id }
            });
            if (!deletedClient) {
                return res.status(404).json({
                    error: "Client not found"
                });
            }
            await clientRepository.remove(deletedClient);
            res.json({ deletedClient })
        } catch (error) {
            console.error(error);
            res.status(500).json({
                error: "Ошибка сервера"
            });
        }

    })
    app.patch('/clients/:id', authMiddleware, async (req, res) => {
        try {
            const { id } = req.params;
            const { name, company, email } = req.body;

            const clientRepo = myDataSource.getRepository(Client);

            const client = await clientRepo.findOne({
                where: { id: Number(req.params.id), userId: req.user.id }
            });

            if (!client) {
                return res.status(404).json({ message: 'Client not found' });
            }

            client.name = name;
            client.company = company;
            client.email = email;

            const updatedClient = await clientRepo.save(client);

            res.json(updatedClient);
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Server error' });
        }
    });

    app.get('/projects', authMiddleware, async (req, res) => {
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

    app.post('/projects', authMiddleware, async (req, res) => {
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
    app.get('/clients', authMiddleware, async (req, res) => {
        try {
            const clients = await myDataSource.getRepository(Client).find({
                where: { userId: req.user.id }
            });
            res.json(clients);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

    app.delete('/projects/:id', authMiddleware, async (req, res) => {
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

    app.patch('/projects/:id', authMiddleware, async (req, res) => {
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

    app.get('/tasks', authMiddleware, async (req, res) => {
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

    app.post('/tasks', authMiddleware, async (req, res) => {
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

    app.patch('/tasks/:id', authMiddleware, async (req, res) => {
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

    app.delete('/tasks/:id', authMiddleware, async (req, res) => {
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


    app.listen(3000, function () {
        console.log("Server started on http://localhost:3000");
    });
}

bootstrap();
