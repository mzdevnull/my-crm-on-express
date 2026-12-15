require("reflect-metadata");
const { WebSocketServer } = require('ws');
const jwt = require('jsonwebtoken');
const { secretKey } = require('./config.js');
const cors = require('cors');
const express = require('express');
const { myDataSource } = require('./db/app-data-source');

const teamMembersRoutes = require('./routes/team-members.js');
const usersRoutes = require('./routes/users.js');
const clientsRoutes = require('./routes/clients.js');
const projectsRoutes = require('./routes/projects.js');
const tasksRoutes = require('./routes/tasks.js');
const financeRoutes = require('./routes/finance.js');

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

    app.use(usersRoutes);
    app.use(teamMembersRoutes);
    app.use(clientsRoutes);
    app.use(projectsRoutes);
    app.use(tasksRoutes);
    app.use(financeRoutes);

    const server = app.listen(3000, function () {
        console.log("Server started on http://localhost:3000");
    });
    const wss = new WebSocketServer({ server });
    const clients = new Map();
    function broadcast(payload) {
        const data = JSON.stringify(payload);
        wss.clients.forEach((client) => {
            if (client.readyState === 1) {
                client.send(data);
            }
        });
    }
    wss.on('connection', (ws, req) => {
        const url = new URL(req.url, 'http://localhost');
        const token = url.searchParams.get('token');
        let user;
        try {
            user = jwt.verify(token, secretKey);
        } catch {
            ws.close(1008, 'invalid token');
            return;
        }
        clients.set(user.id, ws);
        ws.on('close', () => {
            if (clients.get(user.id) === ws) clients.delete(user.id);
        });

        ws.on('message', (data) => {
            let message;
            try {
                message = JSON.parse(data.toString());
            } catch {
                return;
            }


            if (message?.type === 'notification') {
                broadcast({ type: 'notification', content: 'Project created!', username: user.username });
                return;
            }
            if (message?.type === 'notificationToDelete') {
                broadcast({ type: 'notificationToDelete', content: 'Project deleted!', username: user.username });
                return;
            }
            if (message?.type === 'notificationToPatch') {
                broadcast({ type: 'notificationToPatch', content: 'Project datas are changed!', username: user.username });
                return;
            }
            if (message?.type === 'taskNotification') {
                broadcast({ type: 'taskNotification', content: 'Task created!', username: user.username });
                return;
            }
            if (message?.type === 'taskNotificationToDelete') {
                broadcast({ type: 'taskNotificationToDelete', content: 'Task deleted!', username: user.username });
                return;
            }
            if (message?.type === 'taskNotificationToPatch') {
                broadcast({ type: 'taskNotificationToPatch', content: 'Task updated!', username: user.username });
                return;
            }
            if (message?.type === 'AddedClient') {
                broadcast({ type: 'AddedClient', content: 'Client added!' });
                return;
            }
            if (message?.type === 'updateClients') {
                broadcast({ type: 'updateClients' });
                return;
            }


            if (typeof message?.receiverId !== 'number' && typeof message?.receiverId !== 'string') return;
            const receiverId = Number(message.receiverId);
            const content = message.content;
            const client = clients.get(receiverId);
            if (client && client.readyState === 1) {
                broadcast(JSON.stringify({ senderId: user.id, content }));
            }
        });

    });
}

bootstrap();
