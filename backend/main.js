require("reflect-metadata");
const cors = require('cors');
const express = require('express');
const { myDataSource } = require('./db/app-data-source');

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
    app.use(clientsRoutes);
    app.use(projectsRoutes);
    app.use(tasksRoutes);
    app.use(financeRoutes);

    app.listen(3000, function () {
        console.log("Server started on http://localhost:3000");
    });
}

bootstrap();
