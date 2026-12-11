/** Core Event domain entity. */
export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}
