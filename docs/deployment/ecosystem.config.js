// Example only: PM2 process file for a self-managed server (see nginx.conf in this folder).
// Start:   pm2 start ecosystem.config.js --env production
// Survive reboots:   pm2 save && pm2 startup
module.exports = {
    apps: [{
        name: 'dia-beauty',
        cwd: '/srv/dia-beauty/server',
        script: 'src/index.js',
        instances: 2,                 // one process per CPU core; PM2 balances requests between them
        exec_mode: 'cluster',
        max_memory_restart: '300M',   // restart a process that leaks memory
        env_production: {
            NODE_ENV: 'production',
            PORT: 3000                // only reachable from Nginx: the firewall keeps 3000 closed
            // DATABASE_URL and JWT_SECRET are read from /srv/dia-beauty/server/.env (chmod 600), never from this file
        }
    }]
};
