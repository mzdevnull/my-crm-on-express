const express = require('express');
const { authMiddleware } = require('../authMiddleware.js');
const { Client } = require('../db/clients.entity');
const { myDataSource } = require('../db/app-data-source');

const router = express.Router();

router.post('/clients', authMiddleware, async function (req, res) {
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

router.delete('/clients/:id', authMiddleware, async function (req, res) {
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

router.patch('/clients/:id', authMiddleware, async (req, res) => {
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

router.get('/clients', authMiddleware, async (req, res) => {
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

module.exports = router;
