module.exports = {
  apps: [
    {
      name: 'aiabio',
      script: '/home/user/webapp/proxy-server.mjs',
      interpreter: 'node',
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY || process.env.GENSPARK_TOKEN || '',
        OPENAI_BASE_URL: process.env.OPENAI_BASE_URL || 'https://www.genspark.ai/api/llm_proxy/v1'
      },
      watch: false,
      instances: 1,
      exec_mode: 'fork'
    }
  ]
}
