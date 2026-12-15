-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "embedding" vector(768);

-- CreateIndex
-- Edited by hand: Prisma writes a B-tree, which cannot hold a vector of 768 numbers.
-- HNSW finds the nearest vectors by cosine distance (the <=> operator).
CREATE INDEX "projects_embedding_hnsw_idx" ON "projects" USING hnsw ("embedding" vector_cosine_ops);
