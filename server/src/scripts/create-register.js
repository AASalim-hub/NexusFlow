import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/index.js';
import { nextEmployeeId } from '../services/employeeId.js';

if(!process.env.MONGODB_URI){console.error('Set MONGODB_URI in .env first.');process.exit(1)}
const rl=readline.createInterface({input,output});
async function readSecret(prompt){
  if(!input.isTTY||typeof input.setRawMode!=='function')return rl.question(prompt);
  output.write(prompt);input.setRawMode(true);input.resume();let value='';
  return new Promise((resolve,reject)=>{const onData=buffer=>{for(const ch of buffer.toString()){if(ch==='\r'||ch==='\n'){input.setRawMode(false);input.pause();input.removeListener('data',onData);output.write('\n');resolve(value)}else if(ch==='\u0003'){input.setRawMode(false);input.pause();input.removeListener('data',onData);reject(new Error('Cancelled.'))}else if(ch==='\u007f'||ch==='\b'){value=value.slice(0,-1)}else if(ch>=' '){value+=ch}}};input.on('data',onData)});
}
try{
  const name=(await rl.question('Register account full name: ')).trim();
  const email=(await rl.question('Register account email: ')).trim().toLowerCase();
  const password=await readSecret('Initial password (12+ characters): ');
  if(name.length<2||password.length<12||Buffer.byteLength(password,'utf8')>72||!/^\S+@\S+\.\S+$/.test(email))throw new Error('Enter a valid name and email, and a password of 12–72 UTF-8 bytes.');
  await mongoose.connect(process.env.MONGODB_URI);
  await User.init();
  if(await User.exists({registerStationAccount:true}))throw new Error('A register display account already exists.');
  const employeeId=await nextEmployeeId('register');
  const passwordHash=await bcrypt.hash(password,12);
  await User.create({name,email,passwordHash,employeeId,authorized:true,roles:['register'],registerStationAccount:true});
  console.log(`Register display account created with NexusWork ID ${employeeId}. Sign in on the register device to display only the rotating QR code.`);
}catch(e){console.error(e.code===11000?'An account already uses that email.':e.message);process.exitCode=1}
finally{rl.close();if(mongoose.connection.readyState)await mongoose.disconnect()}
