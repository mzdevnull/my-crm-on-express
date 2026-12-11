const express = require('express');
const { authMiddleware } = require('../authMiddleware.js');
const { myDataSource } = require('../db/app-data-source');
const { User } = require('../db/user.entity');
const { TeamMember } = require('../db/team-member.entity');

const router = express.Router();
const users = myDataSource.getRepository(User);
const teamMembers = myDataSource.getRepository(TeamMember);
const userFields = { id: true, username: true };

function getUser(id) {
    return users.findOne({ where: { id }, select: userFields });
}

router.get('/team/members', authMiddleware, async (req, res) => {
    try {
        const ownerId = req.user.id;
        const owner = await getUser(ownerId);
        if (!owner) return res.sendStatus(401);

        const memberships = await teamMembers.find({
            where: { ownerId },
            relations: { member: true },
            select: { memberId: true, member: userFields },
            order: { member: { username: 'ASC' } },
        });

        const members = [{ ...owner, role: 'Owner' }];
        for (const { member } of memberships) {
            members.push({ ...member, role: 'Member' });
        }
        res.json(members);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

router.post('/team/members', authMiddleware, async (req, res) => {
    try {
        const ownerId = req.user.id;
        const memberId = req.body?.userId;
        if (!Number.isSafeInteger(memberId) || memberId <= 0 || memberId === ownerId) {
            return res.status(400).json({ error: 'Invalid member' });
        }

        const member = await getUser(memberId);
        if (!member) return res.status(404).json({ error: 'User not found' });

        await teamMembers.upsert({ ownerId, memberId }, ['ownerId', 'memberId']);
        res.json({ ...member, role: 'Member' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

module.exports = router;
