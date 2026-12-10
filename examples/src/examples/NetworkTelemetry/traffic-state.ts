export type TrafficLevel = 'normal' | 'busy' | 'overloaded'

export type TrafficReading = {
  rate: number
  state: TrafficLevel
}

export type TrafficState = Record<string, TrafficReading | undefined>
