const prisma = require('../utils/db');

const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.trim() === '') {
      return res.json([]);
    }

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { email: { contains: query } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
      },
      take: 10,
    });

    res.json(users);
  } catch (error) {
    console.error('searchUsers error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = {
  searchUsers,
};
