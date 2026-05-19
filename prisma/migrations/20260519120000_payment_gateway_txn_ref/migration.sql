-- AlterTable
ALTER TABLE "payment_transaction" ADD COLUMN "gateway_txn_ref" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "payment_transaction_gateway_txn_ref_key" ON "payment_transaction"("gateway_txn_ref");
