let initialized = false;

async function initDatabase() {
  console.log('Using JSON data store');
}

export async function ensureDbInit() {
  if (!initialized) {
    await initDatabase();
    initialized = true;
  }
}
