const express = require('express');
const { authMiddleware } = require('../authMiddleware.js');
const { Client } = require('../db/clients.entity');
const { Projects } = require('../db/projects.entity');
const { Invoices } = require('../db/invoices.entity');
const { Expenses } = require('../db/expenses.entity');
const { myDataSource } = require('../db/app-data-source');

const router = express.Router();

router.get('/invoices', authMiddleware, async (req, res) => {
        try {
            const invoices = await myDataSource.getRepository(Invoices).find({
                where: { userId: req.user.id },
                relations: { client: true, project: true },
                order: { id: 'DESC' }
            });
            res.json(invoices);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.post('/invoices', authMiddleware, async (req, res) => {
        try {
            const { invoiceNumber, amount, paidAmount, issueDate, dueDate, status, clientId, projectId } = req.body;
            if (!String(invoiceNumber || '').trim()) {
                return res.status(400).json({ error: "Invoice number is required" });
            }

            let client = null;
            if (clientId) {
                client = await myDataSource.getRepository(Client).findOne({
                    where: { id: Number(clientId), userId: req.user.id }
                });
                if (!client) return res.status(400).json({ error: "Client not found" });
            }

            let project = null;
            if (projectId) {
                project = await myDataSource.getRepository(Projects).findOne({
                    where: { id: Number(projectId), userId: req.user.id }
                });
                if (!project) return res.status(400).json({ error: "Project not found" });
            }

            const repository = myDataSource.getRepository(Invoices);
            const invoice = repository.create({
                invoiceNumber,
                amount,
                paidAmount: paidAmount || 0,
                issueDate,
                dueDate,
                status,
                client,
                project,
                userId: req.user.id
            });
            const saved = await repository.save(invoice);
            const result = await repository.findOne({
                where: { id: saved.id, userId: req.user.id },
                relations: { client: true, project: true }
            });
            res.status(201).json(result);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.patch('/invoices/:id', authMiddleware, async (req, res) => {
        try {
            const repository = myDataSource.getRepository(Invoices);
            const invoice = await repository.findOne({
                where: { id: Number(req.params.id), userId: req.user.id },
                relations: { client: true, project: true }
            });
            if (!invoice) return res.status(404).json({ error: "Invoice not found" });

            const { invoiceNumber, amount, paidAmount, issueDate, dueDate, status, clientId, projectId } = req.body;
            if (invoiceNumber !== undefined) {
                if (!String(invoiceNumber).trim()) return res.status(400).json({ error: "Invoice number is required" });
                invoice.invoiceNumber = invoiceNumber;
            }
            if (amount !== undefined) invoice.amount = amount;
            if (paidAmount !== undefined) invoice.paidAmount = paidAmount;
            if (issueDate !== undefined) invoice.issueDate = issueDate;
            if (dueDate !== undefined) invoice.dueDate = dueDate;
            if (status !== undefined) invoice.status = status;
            if (clientId !== undefined) {
                if (!clientId) {
                    invoice.client = null;
                } else {
                    const client = await myDataSource.getRepository(Client).findOne({
                        where: { id: Number(clientId), userId: req.user.id }
                    });
                    if (!client) return res.status(400).json({ error: "Client not found" });
                    invoice.client = client;
                }
            }
            if (projectId !== undefined) {
                if (!projectId) {
                    invoice.project = null;
                } else {
                    const project = await myDataSource.getRepository(Projects).findOne({
                        where: { id: Number(projectId), userId: req.user.id }
                    });
                    if (!project) return res.status(400).json({ error: "Project not found" });
                    invoice.project = project;
                }
            }

            await repository.save(invoice);
            const updated = await repository.findOne({
                where: { id: invoice.id, userId: req.user.id },
                relations: { client: true, project: true }
            });
            res.json(updated);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.delete('/invoices/:id', authMiddleware, async (req, res) => {
        try {
            const repository = myDataSource.getRepository(Invoices);
            const invoice = await repository.findOne({ where: { id: Number(req.params.id), userId: req.user.id } });
            if (!invoice) return res.status(404).json({ error: "Invoice not found" });
            await repository.remove(invoice);
            res.json({ deletedInvoice: invoice });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.get('/expenses', authMiddleware, async (req, res) => {
        try {
            const expenses = await myDataSource.getRepository(Expenses).find({
                where: { userId: req.user.id },
                order: { id: 'DESC' }
            });
            res.json(expenses);
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.post('/expenses', authMiddleware, async (req, res) => {
        try {
            const { title, description, amount, category, date, status } = req.body;
            if (!String(title || '').trim()) return res.status(400).json({ error: "Expense title is required" });

            const repository = myDataSource.getRepository(Expenses);
            const expense = repository.create({
                title,
                description,
                amount,
                category,
                date,
                status,
                userId: req.user.id
            });
            res.status(201).json(await repository.save(expense));
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.patch('/expenses/:id', authMiddleware, async (req, res) => {
        try {
            const repository = myDataSource.getRepository(Expenses);
            const expense = await repository.findOne({ where: { id: Number(req.params.id), userId: req.user.id } });
            if (!expense) return res.status(404).json({ error: "Expense not found" });
            const { title, description, amount, category, date, status } = req.body;
            if (title !== undefined) expense.title = title;
            if (description !== undefined) expense.description = description;
            if (amount !== undefined) expense.amount = amount;
            if (category !== undefined) expense.category = category;
            if (date !== undefined) expense.date = date;
            if (status !== undefined) expense.status = status;
            res.json(await repository.save(expense));
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

router.delete('/expenses/:id', authMiddleware, async (req, res) => {
        try {
            const repository = myDataSource.getRepository(Expenses);
            const expense = await repository.findOne({ where: { id: Number(req.params.id), userId: req.user.id } });
            if (!expense) return res.status(404).json({ error: "Expense not found" });
            await repository.remove(expense);
            res.json({ deletedExpense: expense });
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: "Ошибка сервера" });
        }
    });

module.exports = router;
