import { classifyLocally } from './assistant.mjs';
import { diagnose } from './diagnose.mjs';

process.exitCode = await diagnose(process.env.REPORT_AUTH_ORIGIN, classifyLocally);
