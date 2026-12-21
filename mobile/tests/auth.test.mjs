import test from 'node:test';
import assert from 'node:assert/strict';
import {formProblem,authMessage,validEmail} from '../src/lib/auth.ts';

const form=(f)=>({email:'maria@example.bg',password:'',name:'',code:'',...f});

test('each step asks only for its own fields',()=>{
  assert.equal(formProblem('signin',form({password:'x'})),null);
  assert.match(formProblem('signin',form()),/паролата/);
  assert.match(formProblem('signup',form({password:'12345678'})),/името/);
  assert.match(formProblem('signup',form({name:'Мария',password:'1234567'})),/8 знака/);
  assert.equal(formProblem('signup',form({name:'Мария',password:'12345678'})),null);
  assert.match(formProblem('verify',form({code:'12a456'})),/6-цифрения/);
  assert.equal(formProblem('verify',form({code:' 123456 '})),null);
  assert.equal(formProblem('reset',form()),null);
  assert.equal(formProblem('newPassword',form({email:'',code:'123456',password:'новапарола'})),null);
});

test('email check accepts ordinary addresses only',()=>{
  assert.ok(validEmail(' baba.maria@abv.bg '));
  for(const bad of ['','maria','maria@','maria@abv','ма рия@abv.bg']) assert.ok(!validEmail(bad),bad);
});

test('Supabase errors become Bulgarian guidance',()=>{
  assert.equal(authMessage({code:'invalid_credentials'}),'Грешен имейл или парола.');
  assert.match(authMessage({message:'TypeError: Failed to fetch'}),/Няма връзка/);
  assert.equal(authMessage({code:'something_new'}),'Нещо се обърка. Опитай пак.');
  assert.equal(authMessage(null),'');
});
