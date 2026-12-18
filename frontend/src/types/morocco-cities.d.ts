declare module 'morocco-cities' {
  export interface MoroccoCity {
    id: number;
    region_number: number;
    name: string;
    region_name: string;
    uniq_id: string;
  }

  export const cities: MoroccoCity[];
}
