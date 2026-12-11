import { IClock } from '../domain/ports/IClock';

/** Production clock returning the current system time. */
export class SystemClock implements IClock {
  now(): Date {
    return new Date();
  }
}
