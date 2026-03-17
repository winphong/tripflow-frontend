import * as XLSX from 'xlsx';
import { DayPlan, TripItem } from '../types';

export const downloadExcelTemplate = () => {
  const data = [
    ['Day', 'Date', 'Time', 'Type', 'Activity', 'Location', 'Google Maps Link', 'Notes'],
    ['Day 1', '2026-03-10', '09:00', 'activity', 'Visit Eiffel Tower', 'Eiffel Tower, Paris', 'https://maps.google.com/?q=Eiffel+Tower', 'Book tickets in advance'],
    ['Day 1', '2026-03-10', '12:30', 'food', 'Lunch at Le Comptoir', '9 Carrefour de l\'Odéon, 75006 Paris', '', 'Famous bistro'],
    ['Day 1', '2026-03-10', '15:00', 'activity', 'Louvre Museum', 'Louvre Museum, Paris', 'https://maps.google.com/?q=Louvre+Museum', 'Closed on Tuesdays'],
    ['Day 2', '2026-03-11', '10:00', 'activity', 'Montmartre Walk', 'Montmartre, Paris', '', 'Wear comfortable shoes'],
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Trip Plan');

  XLSX.writeFile(wb, 'Trip_Planning_Template.xlsx');
};

export const parseTripFile = async (file: File): Promise<DayPlan[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

        const dayMap: Record<string, DayPlan> = {};

        jsonData.forEach((row, index) => {
          const date = row['Date'] || row['date'];
          const time = row['Time'] || row['time'] || '00:00';
          const type = (row['Type'] || row['type'] || 'activity').toLowerCase() as TripItem['type'];
          const activity = row['Activity'] || row['activity'] || 'Untitled Activity';
          const location = row['Location'] || row['location'] || '';
          const mapLink = row['Google Maps Link'] || row['google maps link'] || '';
          const notes = row['Notes'] || row['notes'] || '';

          if (!date) return;

          if (!dayMap[date]) {
            dayMap[date] = {
              id: `day-${date}`,
              date: date,
              items: []
            };
          }

          dayMap[date].items.push({
            id: `imported-${index}`,
            time,
            type,
            activity,
            location,
            mapLink,
            notes
          });
        });

        // Sort items by time within each day
        Object.values(dayMap).forEach(day => {
          day.items.sort((a, b) => a.time.localeCompare(b.time));
        });

        // Sort days by date
        const sortedDays = Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date));
        resolve(sortedDays);
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};
