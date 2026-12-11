require("reflect-metadata");
const { WebSocketServer } = require('ws');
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
    wss.on('connection', (ws) => {
        ws.on('message', (data) => {
            let message;
            try {
                message = JSON.parse(data.toString());
            } catch {
                return;
            }
            if (message?.type === 'notification') {
                ws.send(JSON.stringify({ type: 'notification', content: 'Project created!' }));
            }
            if (message?.type === 'notificationToDelete') {
                ws.send(JSON.stringify({ type: 'notificationToDelete', content: 'Project deleted!' }));
            }
            if (message?.type === 'invitation') {
                ws.send(JSON.stringify({ type: 'invitation', content: 'Invitation from admin! Click to admit!' }));
            }
        });
    });
}

bootstrap();
