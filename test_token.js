const jwt = require('jsonwebtoken');
const token = jwt.sign({id: 1, username: 'admin_pl', role: 'program_leader', faculty: 'ICT'}, 'luct-secret-key', {expiresIn: '24h'});
console.log('Token:', token);
