import { expect, test } from '@playwright/test'

test.describe('СБР — E2E сценарии бронирования и конфликтов', () => {
  test('вход, бронирование слота, модальное окно конфликта и отмена брони', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    // 1. Вход под сотрудником
    await page.click('button:has-text("Вход")')
    await page.click('button:has-text("Елена Соколова")')
    await page.click('button:has-text("Войти")')
    await expect(page.locator('button:has-text("Выйти (Елена Соколова)")')).toBeVisible()

    // 2. Бронирование свободного слота 12:00 - 13:00 у Переговорной №405
    const card405 = page.locator('article.card', { hasText: 'Переговорная №405' })
    await card405.locator('button.slot-chip:has-text("12:00 - 13:00")').click()

    await page.fill('#bk-title', 'E2E Встреча команды')
    await page.click('.modal-box button[type="submit"]:has-text("Забронировать")')

    // Проверяем, что слот стал занятым (busy) и бронь появилась справа
    await expect(card405.locator('button.slot-chip:has-text("12:00 - 13:00")')).toHaveClass(/busy/)
    await expect(page.locator('aside', { hasText: 'E2E Встреча команды' })).toBeVisible()

    // 3. Попытка забронировать тот же занятый слот -> модальное окно Ошибка
    await card405.locator('button.slot-chip:has-text("12:00 - 13:00")').click()
    await page.fill('#bk-title', 'Конфликтная встреча')
    await page.click('.modal-box button[type="submit"]:has-text("Забронировать")')

    await expect(page.locator('.modal-box h3:has-text("Ошибка")')).toBeVisible()
    await page.click('button:has-text("Понятно, выбрать другое время")')
    await page.click('.modal-box button:has-text("✕")')

    // 4. Отмена созданной брони
    const bookingCard = page.locator('aside .card', { hasText: 'E2E Встреча команды' })
    await bookingCard.locator('button:has-text("Отменить")').click()
    await expect(page.locator('aside .card', { hasText: 'E2E Встреча команды' })).toHaveCount(0)
  })
})
