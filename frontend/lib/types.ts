export interface Driver {
  id: string;
  name: string;
  nationality: string | null;
  profile_image_url: string | null;
  iracing_customer_id: string;
  current_irating: number;
  current_safety_rating_raw: number;
  current_license_level: number;
  safety_rating_display: string;
  created_at: string;
}

export interface Championship {
  id: string;
  name: string;
  description: string | null;
  year: number;
  is_active: boolean;
  created_at: string;
}

export interface ScoringPosition { finish_position: number; points: number; }
export interface ScoringBonus    { bonus_type: string; points: number; }

export interface Season {
  id: string;
  championship_id: string;
  name: string;
  drop_weeks: number;
  is_active: boolean;
  created_at: string;
  scoring_positions: ScoringPosition[];
  scoring_bonuses: ScoringBonus[];
}

export interface Race {
  id: string;
  season_id: string;
  track_name: string | null;
  series_name: string | null;
  round_number: number;
  race_date: string | null;
  is_completed: boolean;
  iracing_subsession_id: string | null;
}

export interface RaceResult {
  id: string;
  race_id: string;
  driver_id: string;
  driver_name: string;
  finish_position: number;
  laps_led: number;
  incidents: number;
  new_irating: number | null;
  has_fastest_lap: boolean;
  has_pole_position: boolean;
  calculated_points: number;
  safety_rating_display: string;
}

export interface StandingsEntry {
  position: number | null;
  driver_id: string;
  driver_name: string;
  driver_nationality: string | null;
  driver_image: string | null;
  net_points: number;
  total_points: number;
  dropped_points: number;
  wins: number;
  podiums: number;
  fastest_laps: number;
  races_counted: number;
  current_irating: number;
  safety_rating_display: string;
}

export interface UploadLog {
  id: string;
  filename: string | null;
  status: "pending" | "success" | "error";
  error_message: string | null;
  races_created: number;
  results_written: number;
  created_at: string;
}

export interface AdminUser {
  id: string;
  username: string;
  is_active: boolean;
  created_at: string;
}
