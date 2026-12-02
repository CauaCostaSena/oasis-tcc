-- AlterTable
ALTER TABLE `busca` ADD COLUMN `recrutadorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `pasta` ADD COLUMN `criadorId` INTEGER NULL,
    ADD COLUMN `todos` BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE `PastaMembro` (
    `pastaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NOT NULL,

    PRIMARY KEY (`pastaId`, `recrutadorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Portfolio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pastaId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `cor` VARCHAR(191) NOT NULL,
    `criadorId` INTEGER NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Portfolio_pastaId_idx`(`pastaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PortfolioCandidato` (
    `portfolioId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`portfolioId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NotaPortfolio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `portfolioId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NULL,
    `tipo` VARCHAR(191) NOT NULL,
    `texto` TEXT NOT NULL,
    `recrutadorId` INTEGER NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `NotaPortfolio_portfolioId_idx`(`portfolioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Contato` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NULL,
    `portfolioId` INTEGER NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `canal` VARCHAR(191) NOT NULL,
    `resultado` VARCHAR(191) NOT NULL,
    `observacao` TEXT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,

    INDEX `Contato_empresaId_criadoEm_idx`(`empresaId`, `criadoEm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ContatoCandidato` (
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `telefone` VARCHAR(191) NULL,
    `linkedin` VARCHAR(191) NULL,
    `outro` VARCHAR(191) NULL,
    `atualizadoEm` DATETIME(3) NOT NULL,

    PRIMARY KEY (`empresaId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Atributo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `recrutadorId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Atributo_recrutadorId_idx`(`recrutadorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MarcaAtributo` (
    `atributoId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`atributoId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Pasta` ADD CONSTRAINT `Pasta_criadorId_fkey` FOREIGN KEY (`criadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PastaMembro` ADD CONSTRAINT `PastaMembro_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PastaMembro` ADD CONSTRAINT `PastaMembro_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Portfolio` ADD CONSTRAINT `Portfolio_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Portfolio` ADD CONSTRAINT `Portfolio_criadorId_fkey` FOREIGN KEY (`criadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PortfolioCandidato` ADD CONSTRAINT `PortfolioCandidato_portfolioId_fkey` FOREIGN KEY (`portfolioId`) REFERENCES `Portfolio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotaPortfolio` ADD CONSTRAINT `NotaPortfolio_portfolioId_fkey` FOREIGN KEY (`portfolioId`) REFERENCES `Portfolio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotaPortfolio` ADD CONSTRAINT `NotaPortfolio_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_portfolioId_fkey` FOREIGN KEY (`portfolioId`) REFERENCES `Portfolio`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ContatoCandidato` ADD CONSTRAINT `ContatoCandidato_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Atributo` ADD CONSTRAINT `Atributo_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MarcaAtributo` ADD CONSTRAINT `MarcaAtributo_atributoId_fkey` FOREIGN KEY (`atributoId`) REFERENCES `Atributo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Busca` ADD CONSTRAINT `Busca_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
