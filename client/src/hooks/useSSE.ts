import { useEffect, useState, useRef } from 'react';

interface SSEEvent {
  type: string;
  data: any;
}

export function useSSE(url: string, enabled = true) {
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!enabled) {
      // If disabled, cleanup any existing connection
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        setIsConnected(false);
      }
      return;
    }

    // Cleanup any existing connection before creating a new one
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    const connectSSE = () => {
      try {
        const eventSource = new EventSource(url, {
          withCredentials: true
        });

        eventSource.onopen = () => {
          console.log('SSE connected successfully');
          setIsConnected(true);
          setError(null);
        };

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            setEvents(prev => {
              const newEvents = [data, ...prev].slice(0, 200); // Keep only last 200 events
              return newEvents;
            });
          } catch (e) {
            console.error('Failed to parse SSE event:', e);
          }
        };

        eventSource.onerror = (error) => {
          console.error('SSE connection error:', error);
          setIsConnected(false);
          setError('Connection lost. Reconnecting...');
          
          // Close the current connection
          if (eventSource.readyState !== EventSource.CLOSED) {
            eventSource.close();
          }
          
          // Attempt to reconnect after 3 seconds if still enabled
          setTimeout(() => {
            if (enabled && eventSourceRef.current === eventSource) {
              connectSSE();
            }
          }, 3000);
        };

        eventSourceRef.current = eventSource;
      } catch (e) {
        console.error('Failed to create SSE connection:', e);
        setError('Failed to connect to real-time stream');
      }
    };

    connectSSE();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
        setIsConnected(false);
      }
    };
  }, [url, enabled]);

  const clearEvents = () => {
    setEvents([]);
  };

  return {
    events,
    isConnected,
    error,
    clearEvents
  };
}
