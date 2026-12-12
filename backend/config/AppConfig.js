const CREATE = Symbol('AppConfig');
let instance = null;

// Singleton: one validated, read-only configuration object per process.
class AppConfig {
  #values;

  constructor(token, env) {
    if (token !== CREATE) throw new Error('Use AppConfig.load() to read the configuration.');
    this.#values = Object.freeze({
      nodeEnv: env.NODE_ENV || 'development',
      port: env.PORT === undefined || env.PORT === '' ? 5001 : Number(env.PORT),
      mongoUri: env.MONGO_URI || '',
      hasJwtSecret: Boolean(env.JWT_SECRET),
    });
  }

  static load(env = process.env) {
    if (!instance) instance = new AppConfig(CREATE, env);
    return instance;
  }

  static resetForTests() { instance = null; }

  get production() { return this.#values.nodeEnv === 'production'; }
  get port() { return this.#values.port; }
  get mongoUri() { return this.#values.mongoUri; }

  assertServerReady() {
    if (!this.#values.mongoUri || !this.#values.hasJwtSecret) throw new Error('Missing required server configuration.');
    const { port } = this.#values;
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.');
  }
}

module.exports = AppConfig;
