-- Departments
ALTER TABLE "departments"
RENAME COLUMN "name" TO "name_en";
--> statement-breakpoint

ALTER TABLE "departments"
ADD COLUMN "name_ar" varchar(255);
--> statement-breakpoint

UPDATE "departments"
SET "name_ar" = 'الهندسة'
WHERE "name_en" = 'Engineering';
--> statement-breakpoint

ALTER TABLE "departments"
ALTER COLUMN "name_ar" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "departments"
DROP CONSTRAINT "departments_name_unique";
--> statement-breakpoint

ALTER TABLE "departments"
ADD CONSTRAINT "departments_name_ar_unique" UNIQUE("name_ar");
--> statement-breakpoint

ALTER TABLE "departments"
ADD CONSTRAINT "departments_name_en_unique" UNIQUE("name_en");
--> statement-breakpoint

-- Job Titles
ALTER TABLE "job_titles"
RENAME COLUMN "name" TO "name_en";
--> statement-breakpoint

ALTER TABLE "job_titles"
ADD COLUMN "name_ar" varchar(255);
--> statement-breakpoint

ALTER TABLE "job_titles"
ALTER COLUMN "name_ar" SET NOT NULL;
--> statement-breakpoint

ALTER TABLE "job_titles"
DROP CONSTRAINT "job_titles_name_unique";
--> statement-breakpoint

ALTER TABLE "job_titles"
ADD CONSTRAINT "job_titles_name_ar_unique" UNIQUE("name_ar");
--> statement-breakpoint

ALTER TABLE "job_titles"
ADD CONSTRAINT "job_titles_name_en_unique" UNIQUE("name_en");