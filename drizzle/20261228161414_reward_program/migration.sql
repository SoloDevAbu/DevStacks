CREATE TABLE "reward_program" (
	"id" integer PRIMARY KEY,
	"starts_at" timestamp with time zone NOT NULL,
	CONSTRAINT "reward_program_one_row_chk" CHECK ("id" = 1)
);
