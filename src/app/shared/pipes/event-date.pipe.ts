import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from '../utils/date.utils';

@Pipe({
  name: 'eventDate',
})
export class EventDatePipe implements PipeTransform {
  transform(value?: Date): string {
    return formatDate(value);
  }
}
