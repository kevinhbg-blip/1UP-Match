import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const cup=sqliteTable('cup',{id:text('id').primaryKey(),data:text('data').notNull(),revision:integer('revision').notNull().default(0)});
// Images live in the table cup_image, created at runtime by app/cup-images.ts (CREATE TABLE IF NOT EXISTS), so existing databases need no manual migration.
