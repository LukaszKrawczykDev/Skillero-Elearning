import prisma from '../config/prisma.js';

async function addCommission() {
  try {
    const effectiveFrom = new Date('2025-01-01');
    effectiveFrom.setHours(0, 0, 0, 0);

    // Sprawdź czy już istnieje prowizja na tę datę
    const existing = await prisma.commissionHistory.findFirst({
      where: {
        effectiveFrom: effectiveFrom,
      },
    });

    if (existing) {
      console.log('Prowizja na tę datę już istnieje!');
      console.log(`ID: ${existing.historyId}`);
      console.log(`Wartość: ${existing.commissionPercent}%`);
      console.log(`Data: ${existing.effectiveFrom}`);
      return;
    }

    // Sprawdź czy są jakieś przyszłe prowizje i usuń je
    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    const futureCommissions = await prisma.commissionHistory.findMany({
      where: {
        effectiveFrom: { gt: currentDate },
        effectiveTo: null,
      },
    });

    if (futureCommissions.length > 0) {
      console.log(`Usuwanie ${futureCommissions.length} przyszłych prowizji...`);
      await Promise.all(
        futureCommissions.map(c =>
          prisma.commissionHistory.delete({
            where: { historyId: c.historyId },
          })
        )
      );
    }

    // Jeśli effectiveFrom jest w przyszłości, zakończ aktualne prowizje
    if (effectiveFrom > currentDate) {
      const activeCommissions = await prisma.commissionHistory.findMany({
        where: {
          effectiveFrom: { lte: currentDate },
          OR: [
            { effectiveTo: null },
            { effectiveTo: { gte: currentDate } },
          ],
        },
      });

      if (activeCommissions.length > 0) {
        console.log(`Kończenie ${activeCommissions.length} aktywnych prowizji...`);
        await Promise.all(
          activeCommissions.map(c =>
            prisma.commissionHistory.update({
              where: { historyId: c.historyId },
              data: { effectiveTo: new Date(effectiveFrom.getTime() - 1) },
            })
          )
        );
      }
    }

    const commission = await prisma.commissionHistory.create({
      data: {
        commissionPercent: 18.0,
        effectiveFrom: effectiveFrom,
        effectiveTo: null,
        createdBy: null, // System
      },
    });

    console.log('✅ Prowizja została dodana pomyślnie!');
    console.log(`ID: ${commission.historyId}`);
    console.log(`Wartość: ${commission.commissionPercent}%`);
    console.log(`Data obowiązywania od: ${commission.effectiveFrom.toLocaleDateString('pl-PL')}`);

    // Zaktualizuj również ustawienie jeśli to aktualna lub przeszła prowizja
    if (effectiveFrom <= currentDate) {
      await prisma.setting.upsert({
        where: { key: 'commission_rate' },
        update: { value: '0.18' },
        create: {
          key: 'commission_rate',
          value: '0.18',
        },
      });
      console.log('✅ Ustawienie commission_rate zostało zaktualizowane');
    }
  } catch (error) {
    console.error('❌ Błąd podczas dodawania prowizji:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addCommission();
