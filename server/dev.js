require('dotenv').config();
const app = require('./index');
const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Local Express API: http://localhost:${port}/api/health`));
