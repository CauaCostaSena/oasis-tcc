-- CreateTable
CREATE TABLE `FavoritoPasta` (
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `pastaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NULL,
    `remocaoId` INTEGER NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FavoritoPasta_empresaId_githubLogin_idx`(`empresaId`, `githubLogin`),
    PRIMARY KEY (`pastaId`, `empresaId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RemocaoFavorito` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `recrutadorId` INTEGER NULL,
    `motivo` VARCHAR(191) NOT NULL,
    `texto` TEXT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RemocaoFavorito_empresaId_githubLogin_idx`(`empresaId`, `githubLogin`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_empresaId_githubLogin_fkey` FOREIGN KEY (`empresaId`, `githubLogin`) REFERENCES `Favorito`(`empresaId`, `githubLogin`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_remocaoId_fkey` FOREIGN KEY (`remocaoId`) REFERENCES `RemocaoFavorito`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RemocaoFavorito` ADD CONSTRAINT `RemocaoFavorito_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RemocaoFavorito` ADD CONSTRAINT `RemocaoFavorito_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Copia a pasta única de cada favorito para a tabela nova. A coluna antiga Favorito.pastaId fica como estava.
INSERT INTO `FavoritoPasta` (`empresaId`, `githubLogin`, `pastaId`, `recrutadorId`, `criadoEm`)
SELECT `empresaId`, `githubLogin`, `pastaId`, `recrutadorId`, `criadoEm` FROM `Favorito` WHERE `pastaId` IS NOT NULL;
