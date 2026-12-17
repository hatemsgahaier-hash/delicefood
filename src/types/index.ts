export type Category = {
  id: string;
  name: string;
  acronym: string;
  description: string | null;
  image_url: string | null;
  year: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Candidate = {
  id: string;
  category_id: string;
  first_name: string;
  last_name: string;
  description: string | null;
  photo_url: string | null;
  year: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category?: Category;
};

export type EventItem = {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  year: number;
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
  event_media?: EventMedia[];
};

export type EventMedia = {
  id: string;
  event_id: string;
  media_type: 'image' | 'video';
  media_url: string;
  created_at: string;
};

export type Vote = {
  id: string;
  candidate_id: string;
  category_id: string;
  voter_email: string;
  year: number;
  created_at: string;
};

export type VoteSettings = {
  id: number;
  voting_open: boolean;
  current_year: number;
  updated_at: string;
};

export type VoteWithDetails = {
  candidate_id: string;
  category_id: string;
  year: number;
  vote_count: number;
  candidate_first_name: string;
  candidate_last_name: string;
  category_name: string;
  category_acronym: string;
};

export type CategoryVoteCount = {
  category_id: string;
  category_name: string;
  category_acronym: string;
  vote_count: number;
};
