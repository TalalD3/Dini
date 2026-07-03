// PM2 process manager config — keeps Dini running always-on: auto-restart on
// crash, auto-start on server boot.
//
//   npm i -g pm2
//   npm run build                 # build Dini (next start needs it)
//   pm2 start ecosystem.config.js
//   pm2 save && pm2 startup       # persist across reboots (run printed cmd)
//
// Hadith and Quran are bundled offline corpora, so there is NO second process
// to run — this is the only service Dini needs.

module.exports = {
  apps: [
    {
      name: "dini-web",
      cwd: __dirname,
      script: "npm",
      args: "run start",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 2000,
    },
  ],
};
