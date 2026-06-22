export interface Database {
  public: {
    Tables: {
      players: {
        Row: { id: string; name: string; position: string }
        Insert: { id?: string; name: string; position: string }
        Update: { id?: string; name?: string; position?: string }
      }
      workout_days: {
        Row: { id: string; name: string; type: 'gym' | 'home'; order: number; instructions: string | null }
        Insert: { id?: string; name: string; type: 'gym' | 'home'; order: number; instructions?: string | null }
        Update: { id?: string; name?: string; type?: 'gym' | 'home'; order?: number; instructions?: string | null }
      }
      exercises: {
        Row: {
          id: string
          workout_day_id: string
          name: string
          sets: number
          reps: string
          video_url: string | null
          tips: string | null
          order: number
        }
        Insert: {
          id?: string
          workout_day_id: string
          name: string
          sets: number
          reps: string
          video_url?: string | null
          tips?: string | null
          order: number
        }
        Update: {
          id?: string
          workout_day_id?: string
          name?: string
          sets?: number
          reps?: string
          video_url?: string | null
          tips?: string | null
          order?: number
        }
      }
      position_videos: {
        Row: {
          id: string
          title: string
          url: string
          position_tag: string
          equipment_tag: string
          source: 'YouTube' | 'Instagram'
        }
        Insert: {
          id?: string
          title: string
          url: string
          position_tag: string
          equipment_tag: string
          source: 'YouTube' | 'Instagram'
        }
        Update: {
          id?: string
          title?: string
          url?: string
          position_tag?: string
          equipment_tag?: string
          source?: 'YouTube' | 'Instagram'
        }
      }
      checkins: {
        Row: {
          id: string
          player_id: string
          exercise_id: string
          date: string
          done: boolean
          photo_url: string | null
        }
        Insert: {
          id?: string
          player_id: string
          exercise_id: string
          date: string
          done: boolean
          photo_url?: string | null
        }
        Update: {
          id?: string
          player_id?: string
          exercise_id?: string
          date?: string
          done?: boolean
          photo_url?: string | null
        }
      }
    }
  }
}

export type Player = Database['public']['Tables']['players']['Row']
export type WorkoutDay = Database['public']['Tables']['workout_days']['Row']
export type Exercise = Database['public']['Tables']['exercises']['Row']
export type PositionVideo = Database['public']['Tables']['position_videos']['Row']
export type Checkin = Database['public']['Tables']['checkins']['Row']
