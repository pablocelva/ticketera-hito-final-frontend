export interface City {
  id: number;
  code: string;
  name: string;
}

export interface CreateCityPayload {
  code: string;
  name: string;
}

export interface UpdateCityPayload {
  name: string;
}
