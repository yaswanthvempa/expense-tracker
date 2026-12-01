process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const db = require('../src/config/db');

const runId = Date.now();
const userAEmail = `test_user_a_${runId}@example.com`;
const userBEmail = `test_user_b_${runId}@example.com`;

let tokenA = '';
let tokenB = '';
let userAId = null;
let userBId = null;
let incomeCategoryId = null;
let expenseCategoryId = null;
let customCategoryId = null;
let createdTxId = null;
let createdBudgetId = null;

describe('Personal Finance & Expense Tracker API Integration Tests', () => {
  before(async () => {
    await db.testConnection();
  });

  after(async () => {
    // Clean up only the test users created by this test run
    await db.query(
      'DELETE FROM expense_tracker.users WHERE email IN ($1, $2)',
      [userAEmail.toLowerCase(), userBEmail.toLowerCase()]
    );
    await db.pool.end();
  });

  it('TC-01: GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('TC-02: POST /api/auth/register rejects invalid inputs and password mismatch', async () => {
    const emptyRes = await request(app).post('/api/auth/register').send({});
    assert.equal(emptyRes.status, 400);

    const mismatchRes = await request(app).post('/api/auth/register').send({
      full_name: 'Test User',
      email: 'bad-email',
      password: 'Password1',
      confirm_password: 'Password2',
    });
    assert.equal(mismatchRes.status, 400);

    const weakPassRes = await request(app).post('/api/auth/register').send({
      full_name: 'Test User',
      email: 'valid@example.com',
      password: 'short',
      confirm_password: 'short',
    });
    assert.equal(weakPassRes.status, 400);
  });

  it('TC-03: POST /api/auth/register creates user, hashes password, and seeds 13 default categories', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Test User A',
      email: userAEmail,
      password: 'Password123',
      confirm_password: 'Password123',
      currency: 'INR',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, userAEmail.toLowerCase());
    assert.equal(res.body.data.user.password_hash, undefined);

    tokenA = res.body.data.token;
    userAId = res.body.data.user.id;

    const catRes = await request(app)
      .get('/api/categories')
      .set('Authorization', `Bearer ${tokenA}`);

    assert.equal(catRes.status, 200);
    assert.equal(catRes.body.data.categories.length, 13);

    incomeCategoryId = catRes.body.data.categories.find((c) => c.type === 'income' && c.name === 'Salary').id;
    expenseCategoryId = catRes.body.data.categories.find((c) => c.type === 'expense' && c.name === 'Food').id;
    assert.ok(incomeCategoryId);
    assert.ok(expenseCategoryId);
  });

  it('TC-04: POST /api/auth/register rejects duplicate email with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Duplicate User',
      email: userAEmail,
      password: 'Password123',
      confirm_password: 'Password123',
    });

    assert.equal(res.status, 409);
  });

  it('TC-05: POST /api/auth/login rejects wrong password and accepts valid credentials', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'WrongPassword1',
    });
    assert.equal(badRes.status, 401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'Password123',
    });
    assert.equal(goodRes.status, 200);
    assert.ok(goodRes.body.data.token);
    assert.equal(goodRes.body.data.user.password_hash, undefined);
  });

  it('TC-06: Protected routes reject missing/invalid JWT and allow valid JWT', async () => {
    const noTokenRes = await request(app).get('/api/auth/me');
    assert.equal(noTokenRes.status, 401);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badTokenRes.status, 401);

    const okRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(okRes.status, 200);
    assert.equal(okRes.body.data.user.id, userAId);
  });

  it('TC-07: POST /api/transactions validates amount, date, type, category, and description length', async () => {
    const badAmount = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: -50,
        category_id: expenseCategoryId,
        transaction_date: '2026-12-01',
      });
    assert.equal(badAmount.status, 400);

    const badDate = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 100,
        category_id: expenseCategoryId,
        transaction_date: 'not-a-date',
      });
    assert.equal(badDate.status, 400);

    const mismatchedCategoryType = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'income',
        amount: 100,
        category_id: expenseCategoryId, // Food is expense, not income
        transaction_date: '2026-12-01',
      });
    assert.equal(mismatchedCategoryType.status, 400);

    const longDesc = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 100,
        category_id: expenseCategoryId,
        transaction_date: '2026-12-01',
        description: 'x'.repeat(260),
      });
    assert.equal(longDesc.status, 400);
  });

  it('TC-08: Transaction CRUD and exact NUMERIC dashboard calculations', async () => {
    const today = new Date().toISOString().slice(0, 10);

    const incRes = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'income',
        amount: 50000.55,
        category_id: incomeCategoryId,
        transaction_date: today,
        description: 'December Salary',
      });
    assert.equal(incRes.status, 201);
    assert.equal(incRes.body.data.transaction.amount, 50000.55);

    const expRes = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 12000.25,
        category_id: expenseCategoryId,
        transaction_date: today,
        description: 'Monthly Groceries',
      });
    assert.equal(expRes.status, 201);
    createdTxId = expRes.body.data.transaction.id;

    // Filter by search
    const searchRes = await request(app)
      .get('/api/transactions?search=Groceries')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.data.transactions.length, 1);

    // Update transaction
    const updRes = await request(app)
      .put(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 12500.25,
        category_id: expenseCategoryId,
        transaction_date: today,
        description: 'Updated Groceries',
      });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.data.transaction.amount, 12500.25);

    // Verify dashboard summary math
    const dashRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.data.total_income, 50000.55);
    assert.equal(dashRes.body.data.total_expenses, 12500.25);
    assert.equal(dashRes.body.data.available_balance, 37500.3);
  });

  it('TC-09: User isolation prevents User B from accessing User A transactions', async () => {
    const regB = await request(app).post('/api/auth/register').send({
      full_name: 'Test User B',
      email: userBEmail,
      password: 'Password123',
      confirm_password: 'Password123',
    });
    assert.equal(regB.status, 201);
    tokenB = regB.body.data.token;
    userBId = regB.body.data.user.id;
    assert.notEqual(userAId, userBId);

    const readOther = await request(app)
      .get(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(readOther.status, 404);

    const deleteOther = await request(app)
      .delete(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(deleteOther.status, 404);
  });

  it('TC-10: Category CRUD preserves transaction history when category is deleted', async () => {
    const createCat = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Coffee Shops', type: 'expense' });
    assert.equal(createCat.status, 201);
    customCategoryId = createCat.body.data.category.id;

    const today = new Date().toISOString().slice(0, 10);
    const txWithCustom = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 350,
        category_id: customCategoryId,
        transaction_date: today,
        description: 'Espresso',
      });
    assert.equal(txWithCustom.status, 201);
    const customTxId = txWithCustom.body.data.transaction.id;

    const renameCat = await request(app)
      .put(`/api/categories/${customCategoryId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Cafes', type: 'expense' });
    assert.equal(renameCat.status, 200);
    assert.equal(renameCat.body.data.category.name, 'Cafes');

    const delCat = await request(app)
      .delete(`/api/categories/${customCategoryId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delCat.status, 200);

    // Transaction must still exist as Uncategorized
    const txAfterCatDelete = await request(app)
      .get(`/api/transactions/${customTxId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(txAfterCatDelete.status, 200);
    assert.equal(txAfterCatDelete.body.data.transaction.category_id, null);
    assert.equal(txAfterCatDelete.body.data.transaction.category_name, 'Uncategorized');
  });

  it('TC-11: Budget CRUD, duplicate period prevention, and spending tracking', async () => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // Negative budget rejected
    const badBudget = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ category_id: expenseCategoryId, amount_limit: -100, month, year });
    assert.equal(badBudget.status, 400);

    // Create budget lower than spent (12500.25 spent in Food) -> status exceeded
    const createRes = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ category_id: expenseCategoryId, amount_limit: 10000, month, year });
    assert.equal(createRes.status, 201);
    createdBudgetId = createRes.body.data.budget.id;
    assert.equal(createRes.body.data.budget.spent, 12500.25);
    assert.equal(createRes.body.data.budget.status, 'exceeded');

    // Duplicate budget rejected with 409
    const dupRes = await request(app)
      .post('/api/budgets')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ category_id: expenseCategoryId, amount_limit: 15000, month, year });
    assert.equal(dupRes.status, 409);

    // Update budget limit to 20000 -> status ok
    const updRes = await request(app)
      .put(`/api/budgets/${createdBudgetId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ amount_limit: 20000 });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.data.budget.remaining, 7499.75);
    assert.equal(updRes.body.data.budget.status, 'ok');

    // Delete budget
    const delRes = await request(app)
      .delete(`/api/budgets/${createdBudgetId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delRes.status, 200);
  });

  it('TC-12: Dashboard monthly overview and category breakdown endpoints', async () => {
    const monthlyRes = await request(app)
      .get('/api/dashboard/monthly?months=6')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(monthlyRes.status, 200);
    assert.equal(monthlyRes.body.data.monthly.length, 6);

    const catBreakRes = await request(app)
      .get('/api/dashboard/categories?type=expense&scope=all')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(catBreakRes.status, 200);
    assert.equal(catBreakRes.body.data.total, 12850.25);
  });

  it('TC-13: User profile update and password change', async () => {
    const profRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        full_name: 'Test User A Updated',
        email: userAEmail,
        currency: 'USD',
        monthly_income_goal: 4000,
      });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.data.user.currency, 'USD');

    const passRes = await request(app)
      .put('/api/users/change-password')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        current_password: 'Password123',
        new_password: 'NewPassword456',
        confirm_new_password: 'NewPassword456',
      });
    assert.equal(passRes.status, 200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: userAEmail,
      password: 'NewPassword456',
    });
    assert.equal(loginNew.status, 200);
  });

  it('TC-14: Transaction delete and invalid ID handling', async () => {
    const badIdRes = await request(app)
      .get('/api/transactions/not-an-id')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(badIdRes.status, 400);

    const delTxRes = await request(app)
      .delete(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delTxRes.status, 200);

    const afterDel = await request(app)
      .get(`/api/transactions/${createdTxId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(afterDel.status, 404);
  });
});
