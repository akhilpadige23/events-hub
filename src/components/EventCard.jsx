import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { getEventFallbackImage } from '../lib/events';

export function EventCard({ event }) {
  const seatsLeft = event.seats_left ?? Math.max(0, (event.total_seats || 0) - (event.confirmed_count || 0));
  const isFull = seatsLeft <= 0;
  const fallbackImg = getEventFallbackImage(event.category);
  const [imgSrc, setImgSrc] = useState(event.image_url || fallbackImg);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgSrc(event.image_url || fallbackImg);
    setImgFailed(false);
  }, [event.image_url, fallbackImg]);

  const formattedDate = event.event_date
    ? new Date(`${event.event_date}T00:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'TBA';

  return (
    <article className="card overflow-hidden flex flex-col hover:shadow-md transition group">
      <div className="relative h-44 bg-gradient-to-br from-slate-800 via-slate-700 to-primary/80 overflow-hidden">
        {!imgFailed && (
          <img
            src={imgSrc}
            alt={event.title}
            onError={() => {
              if (imgSrc !== fallbackImg) {
                setImgSrc(fallbackImg);
              } else {
                setImgFailed(true);
              }
            }}
            className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
            loading="lazy"
          />
        )}
        {imgFailed && (
          <div className="absolute inset-0 flex items-center justify-center p-4 text-center">
            <span className="font-display text-sm font-bold text-white/90 line-clamp-2">
              {event.title}
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/95 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-text-primary shadow-sm">
          {event.category}
        </span>
        {isFull && (
          <span className="absolute top-3 right-3 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
            Full
          </span>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="space-y-1 flex-1">
          <h3 className="font-display font-bold text-base text-text-primary line-clamp-2 leading-snug">
            {event.title}
          </h3>
          {event.organization_display_name && (
            <p className="text-xs font-medium text-primary">{event.organization_display_name}</p>
          )}
        </div>

        <div className="space-y-1.5 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-text-muted shrink-0" />
            <span>
              {formattedDate}
              {event.event_time ? ` · ${event.event_time.slice(0, 5)}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-text-muted shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-text-muted shrink-0" />
            <span className={isFull ? 'font-semibold text-red-600' : 'font-medium text-text-primary'}>
              {isFull ? '0 seats left' : `${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`}
            </span>
          </div>
        </div>

        <Link
          to={`/events/${event.id}`}
          className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-3 py-2 text-xs font-semibold text-text-primary hover:border-primary hover:text-primary transition"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
