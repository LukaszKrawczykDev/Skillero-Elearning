-- CreateTable
CREATE TABLE "commission_history" (
    "history_id" SERIAL NOT NULL,
    "commission_percent" DECIMAL(5,2) NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" INTEGER,

    CONSTRAINT "commission_history_pkey" PRIMARY KEY ("history_id")
);

-- CreateIndex
CREATE INDEX "commission_history_effective_from_idx" ON "commission_history"("effective_from");

-- AddForeignKey
ALTER TABLE "commission_history" ADD CONSTRAINT "commission_history_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
