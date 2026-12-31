import { sqliteTable,text,integer,primaryKey } from 'drizzle-orm/sqlite-core';
export const musicRooms=sqliteTable('music_rooms',{
 code:text('code').primaryKey(),hostHash:text('host_hash').notNull(),players:text('players').notNull(),
 phase:text('phase').notNull(),round:integer('round').notNull(),endAt:integer('end_at').notNull(),
 seconds:integer('seconds').notNull(),answer:text('answer'),expires:integer('expires').notNull()
});
export const musicSeats=sqliteTable('music_seats',{code:text('code').notNull(),seat:integer('seat').notNull(),tokenHash:text('token_hash').notNull()},t=>[primaryKey({columns:[t.code,t.seat]})]);
export const musicScores=sqliteTable('music_scores',{code:text('code').notNull(),round:integer('round').notNull(),seat:integer('seat').notNull(),points:integer('points').notNull()},t=>[primaryKey({columns:[t.code,t.round,t.seat]})]);
