-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "checklist" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "QuestionBankItem" ADD COLUMN     "checklist" JSONB NOT NULL DEFAULT '[]';
