-- Up Migration
-- Contas de demonstração. Senhas: estudante-demo-123 e publicador-demo-123.
-- Hashes gerados com hashPassword (scrypt) de services/login/src/password.ts.
INSERT INTO auth.accounts (id, email, role, password_hash) VALUES
  ('00000000-0000-4000-8000-000000000001', 'estudante@example.test', 'student',
   '87829dbf84dd3ece1e4f6f4d158c1728:e8b6c9a260058fef9243677e2c47ce99e93046e9f71485219d2e7e755ef098ce047f11a48c59f89317defc25107bc112744f986e4f9527f4040d4e96c7669d0d'),
  ('00000000-0000-4000-8000-000000000002', 'publicador@example.test', 'publisher',
   '58dd8b1188a1c529d4f83da843c14316:a9ca8a852a56817436cd5aa75d8e871d5f40ba578cde5bec0eea13a016f89fe2e5d95299955dc348a86572e3851cb9a04681dd54023c461a686b2b9edc47450f')
-- Bancos que já rodaram o antigo npm run seed têm essas contas: mantém as existentes.
ON CONFLICT (email) DO NOTHING;

-- Down Migration
DELETE FROM auth.accounts WHERE email IN ('estudante@example.test', 'publicador@example.test');
