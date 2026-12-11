import { Request, Response } from 'express';
import { EventService } from '../../services/EventService';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema
} from '../validators/eventValidators';

/** HTTP adapter for Event management and search endpoints. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const payload = createEventSchema.parse(req.body);
    const created = await this.eventService.createEvent(payload);
    res.status(201).json(created);
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listUpcomingEvents();
    res.status(200).json(events);
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = searchEventsQuerySchema.parse(req.query);
    const events = await this.eventService.searchEvents(filters);
    res.status(200).json(events);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const payload = updateEventSchema.parse(req.body);
    const updated = await this.eventService.updateEvent(String(req.params.id), payload);
    res.status(200).json(updated);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(String(req.params.id));
    res.status(204).send();
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { seats } = addSeatsSchema.parse(req.body);
    const updated = await this.eventService.addSeats(String(req.params.id), seats);
    res.status(200).json(updated);
  };
}
