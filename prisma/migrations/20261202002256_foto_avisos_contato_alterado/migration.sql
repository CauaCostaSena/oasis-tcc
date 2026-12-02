-- AlterTable
ALTER TABLE `contato` ADD COLUMN `alteradoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `recrutador` ADD COLUMN `avisos` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `fotoEm` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `FotoRecrutador` (
    `recrutadorId` INTEGER NOT NULL,
    `dados` MEDIUMTEXT NOT NULL,

    PRIMARY KEY (`recrutadorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_alteradoPorId_fkey` FOREIGN KEY (`alteradoPorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FotoRecrutador` ADD CONSTRAINT `FotoRecrutador_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
