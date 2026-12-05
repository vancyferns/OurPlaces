import { createDirectus, rest, staticToken, createCollection, createField, createRelation } from '@directus/sdk';

// Replace with your Directus URL and an Admin Token
const DIRECTUS_URL = process.env.NEXT_PUBLIC_DIRECTUS_URL || 'http://localhost:8055';
const ADMIN_TOKEN = process.env.DIRECTUS_ADMIN_TOKEN || 'your_directus_admin_token_here';

const client = createDirectus(DIRECTUS_URL).with(staticToken(ADMIN_TOKEN)).with(rest());

async function setup() {
  console.log("🚀 Bootstrapping Directus Schema...");

  try {
    // 1. MEMORIES
    console.log("Creating 'memories' collection...");
    await client.request(createCollection({
      collection: 'memories',
      meta: { icon: 'map', note: 'Core memories collection' },
      schema: {},
      fields: [
        {
          field: 'id',
          type: 'uuid',
          meta: {
            special: ['uuid'],
            interface: 'input',
            readonly: true
          },
          schema: {
            is_primary_key: true,
            has_auto_increment: false
          }
        }
      ]
    }));

    await client.request(createField('memories', {
      field: 'title',
      type: 'string',
      meta: { interface: 'input' }
    }));
    
    await client.request(createField('memories', {
      field: 'description',
      type: 'text',
      meta: { interface: 'textarea' }
    }));

    await client.request(createField('memories', {
      field: 'date',
      type: 'dateTime',
      meta: { interface: 'datetime' }
    }));

    await client.request(createField('memories', {
      field: 'location',
      type: 'geometry',
      meta: { interface: 'map' }
    }));

    await client.request(createField('memories', {
      field: 'location_name',
      type: 'string',
      meta: { interface: 'input' }
    }));

    await client.request(createField('memories', {
      field: 'cover_image',
      type: 'uuid',
      meta: { interface: 'file-image' }
    }));

    await client.request(createField('memories', {
      field: 'category',
      type: 'string',
      meta: {
        interface: 'select-dropdown',
        options: {
          choices: [
            { text: 'School', value: 'school' },
            { text: 'Travel', value: 'travel' },
            { text: 'Birthday', value: 'birthday' },
            { text: 'University', value: 'university' },
            { text: 'Everyday', value: 'everyday' }
          ]
        }
      }
    }));

    // 2. THREAD ENTRIES
    console.log("Creating 'thread_entries' collection...");
    await client.request(createCollection({
      collection: 'thread_entries',
      meta: { icon: 'chat', note: 'Messages and media in a memory' },
      schema: {},
      fields: [
        {
          field: 'id',
          type: 'uuid',
          meta: {
            special: ['uuid'],
            interface: 'input',
            readonly: true
          },
          schema: {
            is_primary_key: true,
            has_auto_increment: false
          }
        }
      ]
    }));

    await client.request(createField('thread_entries', {
      field: 'type',
      type: 'string',
      meta: {
        interface: 'select-dropdown',
        options: {
          choices: [
            { text: 'Text', value: 'text' },
            { text: 'Voice', value: 'voice' },
            { text: 'Photo', value: 'photo' },
            { text: 'Video', value: 'video' },
            { text: 'Reaction', value: 'reaction' }
          ]
        }
      }
    }));

    await client.request(createField('thread_entries', {
      field: 'content',
      type: 'text',
      meta: { interface: 'textarea' }
    }));

    await client.request(createField('thread_entries', {
      field: 'photos',
      type: 'json',
      meta: { interface: 'files' }
    }));

    await client.request(createField('thread_entries', {
      field: 'voice_note',
      type: 'uuid',
      meta: { interface: 'file' }
    }));

    await client.request(createField('thread_entries', {
      field: 'is_future_message',
      type: 'boolean',
      meta: { interface: 'boolean' }
    }));

    await client.request(createField('thread_entries', {
      field: 'unlock_date',
      type: 'dateTime',
      meta: { interface: 'datetime' }
    }));

    // Add Memory Relationship
    await client.request(createField('thread_entries', {
      field: 'memory_id',
      type: 'uuid',
      meta: { interface: 'select-dropdown-m2o' }
    }));
    await client.request(createRelation({
      collection: 'thread_entries',
      field: 'memory_id',
      related_collection: 'memories'
    }));

    // 3. CAPSULES
    console.log("Creating 'memory_capsules' collection...");
    await client.request(createCollection({
      collection: 'memory_capsules',
      meta: { icon: 'lock', note: 'Time-locked capsules' },
      schema: {},
      fields: [
        {
          field: 'id',
          type: 'uuid',
          meta: {
            special: ['uuid'],
            interface: 'input',
            readonly: true
          },
          schema: {
            is_primary_key: true,
            has_auto_increment: false
          }
        }
      ]
    }));

    await client.request(createField('memory_capsules', {
      field: 'title',
      type: 'string',
      meta: { interface: 'input' }
    }));

    await client.request(createField('memory_capsules', {
      field: 'unlock_date',
      type: 'dateTime',
      meta: { interface: 'datetime' }
    }));

    await client.request(createField('memory_capsules', {
      field: 'is_unlocked',
      type: 'boolean',
      meta: { interface: 'boolean' }
    }));

    console.log("✅ Schema successfully bootstrapped!");
  } catch (error) {
    console.error("❌ Failed to setup schema:", error.errors || error);
  }
}

setup();
