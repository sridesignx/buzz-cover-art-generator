export const occasionImages: Record<string, string> = {
  party: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&h=600&fit=crop",
  birthday: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=600&h=600&fit=crop",
  festival: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&h=600&fit=crop",
  playdate: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=600&h=600&fit=crop",
  hike: "https://images.unsplash.com/photo-1551632811-561732d1e306?w=600&h=600&fit=crop",
  movie: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&h=600&fit=crop",
  date: "https://images.unsplash.com/photo-1529543544277-750e820e4970?w=600&h=600&fit=crop",
  concert: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=600&h=600&fit=crop",
  default: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&h=600&fit=crop",
};

export function getOccasionImage(eventType: string | undefined): string {
  if (!eventType) return occasionImages.default;
  const key = eventType.toLowerCase();
  return occasionImages[key] || occasionImages.default;
}
