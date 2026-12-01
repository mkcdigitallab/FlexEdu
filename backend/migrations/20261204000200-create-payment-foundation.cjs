'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('coupons', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      code: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      discount_type: { type: Sequelize.ENUM('percentage', 'fixed'), allowNull: false },
      discount_value: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      starts_at: { type: Sequelize.DATE, allowNull: true },
      ends_at: { type: Sequelize.DATE, allowNull: true },
      max_redemptions: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      redemption_count: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.createTable('orders', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' },
      course_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'courses', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' },
      coupon_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'coupons', key: 'id' }, onDelete: 'SET NULL', onUpdate: 'RESTRICT' },
      amount_cents: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false, defaultValue: 'XOF' },
      status: { type: Sequelize.ENUM('pending', 'paid', 'cancelled', 'refunded'), allowNull: false, defaultValue: 'pending' },
      idempotency_key: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      paid_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.createTable('payments', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true },
      order_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'orders', key: 'id' }, onDelete: 'RESTRICT', onUpdate: 'RESTRICT' },
      provider: { type: Sequelize.STRING(32), allowNull: false },
      provider_reference: { type: Sequelize.STRING(160), allowNull: true },
      event_id: { type: Sequelize.STRING(160), allowNull: true, unique: true },
      status: { type: Sequelize.ENUM('pending', 'succeeded', 'failed', 'cancelled'), allowNull: false, defaultValue: 'pending' },
      amount_cents: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      currency: { type: Sequelize.STRING(3), allowNull: false },
      provider_payload: { type: Sequelize.JSON, allowNull: true },
      paid_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('orders', ['user_id', 'status', 'created_at'], { name: 'orders_user_status_created_idx' })
    await queryInterface.addIndex('orders', ['course_id', 'status'], { name: 'orders_course_status_idx' })
    await queryInterface.addIndex('payments', ['order_id', 'status'], { name: 'payments_order_status_idx' })
    await queryInterface.addIndex('payments', ['provider', 'provider_reference'], { name: 'payments_provider_reference_idx' })
  },
  async down(queryInterface) {
    await queryInterface.removeIndex('payments', 'payments_provider_reference_idx')
    await queryInterface.removeIndex('payments', 'payments_order_status_idx')
    await queryInterface.removeIndex('orders', 'orders_course_status_idx')
    await queryInterface.removeIndex('orders', 'orders_user_status_created_idx')
    await queryInterface.dropTable('payments')
    await queryInterface.dropTable('orders')
    await queryInterface.dropTable('coupons')
  },
}
