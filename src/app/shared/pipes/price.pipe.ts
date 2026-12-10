import { Pipe, PipeTransform } from '@angular/core';
import { formatPrice } from '../utils/currency.utils';

@Pipe({
  name: 'clpPrice',
})
export class PricePipe implements PipeTransform {
  transform(value: number): string {
    return formatPrice(value);
  }
}
