/** Clock abstraction to make time-dependent domain rules deterministic in tests. */
export interface IClock {
  now(): Date;
}
