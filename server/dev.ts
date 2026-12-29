import { createApp } from './app.js';

const port = Number(process.env.TOWN ?? 3101); // another number runs a second town next to this one
createApp().server.listen(port, () => console.log(`town server on :${port}`));
