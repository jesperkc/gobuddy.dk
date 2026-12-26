export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12"
  }
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          { foreignKeyName: "blocks_blocked_id_fkey"; columns: ["blocked_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["profile_id"] },
          { foreignKeyName: "blocks_blocker_id_fkey"; columns: ["blocker_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["profile_id"] },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          handled_at: string | null
          id: number
          reason: string
          reported_id: string
          reporter_id: string | null
        }
        Insert: {
          created_at?: string
          details?: string | null
          handled_at?: string | null
          id?: never
          reason: string
          reported_id: string
          reporter_id?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          handled_at?: string | null
          id?: never
          reason?: string
          reported_id?: string
          reporter_id?: string | null
        }
        Relationships: [
          { foreignKeyName: "reports_reported_id_fkey"; columns: ["reported_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["profile_id"] },
          { foreignKeyName: "reports_reporter_id_fkey"; columns: ["reporter_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["profile_id"] },
        ]
      }
      activity_post_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          profile_id: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          profile_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "activity_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_post_comments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      activity_post_likes: {
        Row: {
          created_at: string
          post_id: string
          profile_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          profile_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "activity_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_post_likes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      activity_post_media: {
        Row: {
          created_at: string | null
          id: string
          media_type: string
          post_id: string
          sort_order: number | null
          source: string
          url: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          media_type?: string
          post_id: string
          sort_order?: number | null
          source?: string
          url: string
        }
        Update: {
          created_at?: string | null
          id?: string
          media_type?: string
          post_id?: string
          sort_order?: number | null
          source?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_post_media_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "activity_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_posts: {
        Row: {
          activity_date: string | null
          created_at: string | null
          description: string | null
          distance_m: number | null
          duration_s: number | null
          elevation_m: number | null
          id: string
          interest_id: string | null
          private: boolean
          profile_id: string
          source: string
          source_data: Json | null
          source_id: string | null
          source_url: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          activity_date?: string | null
          created_at?: string | null
          description?: string | null
          distance_m?: number | null
          duration_s?: number | null
          elevation_m?: number | null
          id?: string
          interest_id?: string | null
          private?: boolean
          profile_id: string
          source?: string
          source_data?: Json | null
          source_id?: string | null
          source_url?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          activity_date?: string | null
          created_at?: string | null
          description?: string | null
          distance_m?: number | null
          duration_s?: number | null
          elevation_m?: number | null
          id?: string
          interest_id?: string | null
          private?: boolean
          profile_id?: string
          source?: string
          source_data?: Json | null
          source_id?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_posts_interest_id_fkey"
            columns: ["interest_id"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
          {
            foreignKeyName: "activity_posts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      bio_suggestion_log: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      email_verifications: {
        Row: {
          user_id: string
          verified_at: string
        }
        Insert: {
          user_id: string
          verified_at?: string
        }
        Update: {
          user_id?: string
          verified_at?: string
        }
        Relationships: []
      }
      event_imports: {
        Row: {
          added: number
          moved: number
          problem: string | null
          ran_at: string
          source: string
        }
        Insert: {
          added?: number
          moved?: number
          problem?: string | null
          ran_at?: string
          source: string
        }
        Update: {
          added?: number
          moved?: number
          problem?: string | null
          ran_at?: string
          source?: string
        }
        Relationships: []
      }
      event_interests: {
        Row: {
          event_id: string
          interest_id: string
        }
        Insert: {
          event_id: string
          interest_id: string
        }
        Update: {
          event_id?: string
          interest_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_interests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_interests_interest_id_fkey"
            columns: ["interest_id"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
        ]
      }
      event_participants: {
        Row: {
          event_id: string
          joined_at: string
          profile_id: string
        }
        Insert: {
          event_id: string
          joined_at?: string
          profile_id: string
        }
        Update: {
          event_id?: string
          joined_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      events: {
        Row: {
          away_team_id: number | null
          cancelled_at: string | null
          competition: string | null
          created_at: string
          creator_id: string
          date_type: string
          description: string | null
          end_date: string | null
          event_date: string | null
          event_id: string
          event_time: string | null
          event_url: string | null
          event_weekdays: number[] | null
          external_id: string | null
          external_url: string | null
          hidden_at: string | null
          home_team_id: number | null
          image_url: string | null
          kind: string
          latitude: number
          longitude: number
          max_participants: number | null
          nationwide: boolean
          parent_event_id: string | null
          place_name: string
          slug: string
          source: string | null
          source_starts_at: string | null
          starts_at: string | null
          time_of_day: string[] | null
          title: string
          updated_at: string
          venue_name: string | null
        }
        Insert: {
          away_team_id?: number | null
          cancelled_at?: string | null
          competition?: string | null
          created_at?: string
          creator_id: string
          date_type?: string
          description?: string | null
          end_date?: string | null
          event_date?: string | null
          event_id?: string
          event_time?: string | null
          event_url?: string | null
          event_weekdays?: number[] | null
          external_id?: string | null
          external_url?: string | null
          hidden_at?: string | null
          home_team_id?: number | null
          image_url?: string | null
          kind?: string
          latitude: number
          longitude: number
          max_participants?: number | null
          nationwide?: boolean
          parent_event_id?: string | null
          place_name: string
          slug?: string
          source?: string | null
          source_starts_at?: string | null
          starts_at?: string | null
          time_of_day?: string[] | null
          title: string
          updated_at?: string
          venue_name?: string | null
        }
        Update: {
          away_team_id?: number | null
          cancelled_at?: string | null
          competition?: string | null
          created_at?: string
          creator_id?: string
          date_type?: string
          description?: string | null
          end_date?: string | null
          event_date?: string | null
          event_id?: string
          event_time?: string | null
          event_url?: string | null
          event_weekdays?: number[] | null
          external_id?: string | null
          external_url?: string | null
          hidden_at?: string | null
          home_team_id?: number | null
          image_url?: string | null
          kind?: string
          latitude?: number
          longitude?: number
          max_participants?: number | null
          nationwide?: boolean
          parent_event_id?: string | null
          place_name?: string
          slug?: string
          source?: string | null
          source_starts_at?: string | null
          starts_at?: string | null
          time_of_day?: string[] | null
          title?: string
          updated_at?: string
          venue_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "events_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_parent_event_id_fkey"
            columns: ["parent_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      funnel_events: {
        Row: {
          created_at: string
          event: string
          id: number
          props: Json | null
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          event: string
          id?: never
          props?: Json | null
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          id?: never
          props?: Json | null
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      hi5s: {
        Row: {
          created_at: string
          receiver_id: string
          sender_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          receiver_id: string
          sender_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          receiver_id?: string
          sender_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      interest_relations: {
        Row: {
          created_at: string
          interest_id_a: string
          interest_id_b: string
          score: number
          source: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          interest_id_a: string
          interest_id_b: string
          score: number
          source?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          interest_id_a?: string
          interest_id_b?: string
          score?: number
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interest_relations_interest_id_a_fkey"
            columns: ["interest_id_a"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
          {
            foreignKeyName: "interest_relations_interest_id_b_fkey"
            columns: ["interest_id_b"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
        ]
      }
      interest_tags: {
        Row: {
          interest_id: string
          tag: string
        }
        Insert: {
          interest_id: string
          tag: string
        }
        Update: {
          interest_id?: string
          tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "interest_tags_interest_id_fkey"
            columns: ["interest_id"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
        ]
      }
      interests: {
        Row: {
          category: string
          created_at: string
          custom: boolean
          custom_added_by: string | null
          icon: string
          interest_da: string
          interest_en: string
          interest_id: string
          onboarding: boolean
          parent_interest_id: string | null
          slug: string
        }
        Insert: {
          category?: string
          created_at?: string
          custom?: boolean
          custom_added_by?: string | null
          icon?: string
          interest_da?: string
          interest_en?: string
          interest_id?: string
          onboarding?: boolean
          parent_interest_id?: string | null
          slug?: string
        }
        Update: {
          category?: string
          created_at?: string
          custom?: boolean
          custom_added_by?: string | null
          icon?: string
          interest_da?: string
          interest_en?: string
          interest_id?: string
          onboarding?: boolean
          parent_interest_id?: string | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "interests_custom_added_by_fkey"
            columns: ["custom_added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "interests_parent_interest_id_fkey"
            columns: ["parent_interest_id"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: number
          read_at: string | null
          receiver_id: string
          sender_id: string
          unsent_at: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: never
          read_at?: string | null
          receiver_id: string
          sender_id: string
          unsent_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: never
          read_at?: string | null
          receiver_id?: string
          sender_id?: string
          unsent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          created_at: string
          data: Json
          event_id: string
          id: number
          read_at: string | null
          type: string
          user_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          data?: Json
          event_id: string
          id?: never
          read_at?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          data?: Json
          event_id?: string
          id?: never
          read_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          approx_latitude: number | null
          approx_longitude: number | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          coordinates: unknown
          country: string | null
          country_code: string | null
          created_at: string | null
          email: string | null
          email_verified: boolean
          first_name: string | null
          house_number: string | null
          last_name: string | null
          latitude: number | null
          longitude: number | null
          newsletter: boolean
          postcode: string | null
          profile_id: string
          road: string | null
          slug: string
        }
        Insert: {
          age?: number | null
          approx_latitude?: number | null
          approx_longitude?: number | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          coordinates?: unknown
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          email?: string | null
          email_verified?: boolean
          first_name?: string | null
          house_number?: string | null
          last_name?: string | null
          latitude?: number | null
          longitude?: number | null
          newsletter?: boolean
          postcode?: string | null
          profile_id?: string
          road?: string | null
          slug?: string
        }
        Update: {
          age?: number | null
          approx_latitude?: number | null
          approx_longitude?: number | null
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          coordinates?: unknown
          country?: string | null
          country_code?: string | null
          created_at?: string | null
          email?: string | null
          email_verified?: boolean
          first_name?: string | null
          house_number?: string | null
          last_name?: string | null
          latitude?: number | null
          longitude?: number | null
          newsletter?: boolean
          postcode?: string | null
          profile_id?: string
          road?: string | null
          slug?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          id: number
          permission: Database["public"]["Enums"]["app_permission"]
          role: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          id?: number
          permission: Database["public"]["Enums"]["app_permission"]
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          id?: number
          permission?: Database["public"]["Enums"]["app_permission"]
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      strava_connections: {
        Row: {
          access_token: string
          athlete_data: Json | null
          created_at: string | null
          id: string
          profile_id: string
          refresh_token: string
          strava_athlete_id: number
          token_expires_at: string
          updated_at: string | null
        }
        Insert: {
          access_token: string
          athlete_data?: Json | null
          created_at?: string | null
          id?: string
          profile_id: string
          refresh_token: string
          strava_athlete_id: number
          token_expires_at: string
          updated_at?: string | null
        }
        Update: {
          access_token?: string
          athlete_data?: Json | null
          created_at?: string | null
          id?: string
          profile_id?: string
          refresh_token?: string
          strava_athlete_id?: number
          token_expires_at?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "strava_connections_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      teams: {
        Row: {
          color: string | null
          country_code: string | null
          crest_hidden: boolean
          crest_path: string | null
          id: number
          kind: string
          name: string
        }
        Insert: {
          color?: string | null
          country_code?: string | null
          crest_hidden?: boolean
          crest_path?: string | null
          id: number
          kind: string
          name: string
        }
        Update: {
          color?: string | null
          country_code?: string | null
          crest_hidden?: boolean
          crest_path?: string | null
          id?: number
          kind?: string
          name?: string
        }
        Relationships: []
      }
      user_favourite_countries: {
        Row: {
          country_code: string
          created_at: string
          gender: string
          profile_id: string
        }
        Insert: {
          country_code: string
          created_at?: string
          gender: string
          profile_id: string
        }
        Update: {
          country_code?: string
          created_at?: string
          gender?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favourite_countries_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      user_favourite_teams: {
        Row: {
          created_at: string
          profile_id: string
          team_id: number
        }
        Insert: {
          created_at?: string
          profile_id: string
          team_id: number
        }
        Update: {
          created_at?: string
          profile_id?: string
          team_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_favourite_teams_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "user_favourite_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      user_interests: {
        Row: {
          created_at: string
          description: string
          id: number
          interest_id: string
          is_non_interest: boolean
          profile_id: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: number
          interest_id?: string
          is_non_interest?: boolean
          profile_id?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: number
          interest_id?: string
          is_non_interest?: boolean
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_interests_interest_id_fkey"
            columns: ["interest_id"]
            isOneToOne: false
            referencedRelation: "interests"
            referencedColumns: ["interest_id"]
          },
          {
            foreignKeyName: "user_interests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: number
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: number
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: number
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey1"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_blocked_with: { Args: { p_other: string }; Returns: boolean }
      my_blocked_profiles: {
        Args: never
        Returns: { city: string; first_name: string; profile_id: string }[]
      }
      admin_list_profiles: {
        Args: never
        Returns: {
          age: number | null
          approx_latitude: number | null
          approx_longitude: number | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          coordinates: unknown
          country: string | null
          country_code: string | null
          created_at: string | null
          email: string | null
          email_verified: boolean
          first_name: string | null
          house_number: string | null
          last_name: string | null
          latitude: number | null
          longitude: number | null
          newsletter: boolean
          postcode: string | null
          profile_id: string
          road: string | null
          slug: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_unused_custom_interests_delete: { Args: never; Returns: undefined }
      favourite_team_options: {
        Args: never
        Returns: {
          color: string | null
          country_code: string | null
          crest_hidden: boolean
          crest_path: string | null
          id: number
          kind: string
          name: string
        }[]
        SetofOptions: {
          from: "*"
          to: "teams"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_full_profile: {
        Args: { p_id: string }
        Returns: {
          age: number | null
          approx_latitude: number | null
          approx_longitude: number | null
          avatar_url: string | null
          bio: string | null
          city: string | null
          coordinates: unknown
          country: string | null
          country_code: string | null
          created_at: string | null
          email: string | null
          email_verified: boolean
          first_name: string | null
          house_number: string | null
          last_name: string | null
          latitude: number | null
          longitude: number | null
          newsletter: boolean
          postcode: string | null
          profile_id: string
          road: string | null
          slug: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_related_interests: {
        Args: { min_score?: number; my_ids: string[] }
        Returns: {
          my_id: string
          related_id: string
          score: number
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      is_email_verified: { Args: never; Returns: boolean }
      is_import_secret: { Args: { candidate: string }; Returns: boolean }
      mark_chat_read: { Args: { p_buddy_id: string }; Returns: undefined }
      mark_notifications_read: { Args: { p_ids?: number[] }; Returns: undefined }
      mark_email_verified: { Args: never; Returns: string }
      unsend_message: {
        Args: { p_message_id: number }
        Returns: {
          content: string
          created_at: string
          id: number
          read_at: string | null
          receiver_id: string
          sender_id: string
          unsent_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_permission: "channels.delete" | "messages.delete"
      app_role: "admin" | "moderator"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_permission: ["channels.delete", "messages.delete"],
      app_role: ["admin", "moderator"],
    },
  },
} as const
