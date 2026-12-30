// Generated from supabase/migrations by npm run types:db. Do not edit by hand.
export type Json = string | number | boolean | null | {
    [key: string]: Json | undefined;
} | Json[];
export type Database = {
    "public": {
        Tables: {
            "blocks": {
                Row: {
                    "blocked_id": string;
                    "blocker_id": string;
                    "created_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "blocked_id": string;
                    "blocker_id": string;
                    "created_at"?: string;
                };
                Update: {
                    "blocked_id"?: string;
                    "blocker_id"?: string;
                    "created_at"?: string;
                };
                Relationships: [
                ];
            };
            "categories": {
                Row: {
                    "id": number;
                    "name_bg": string;
                    "slug": string;
                    "sort": number;
                };
                ComputedFields: never;
                Insert: {
                    "id"?: never;
                    "name_bg": string;
                    "slug": string;
                    "sort"?: number;
                };
                Update: {
                    "id"?: never;
                    "name_bg"?: string;
                    "slug"?: string;
                    "sort"?: number;
                };
                Relationships: [
                ];
            };
            "districts": {
                Row: {
                    "id": string;
                    "name": string;
                    "point": unknown;
                    "settlement_id": number;
                    "source": string;
                };
                ComputedFields: never;
                Insert: {
                    "id": string;
                    "name": string;
                    "point": unknown;
                    "settlement_id": number;
                    "source": string;
                };
                Update: {
                    "id"?: string;
                    "name"?: string;
                    "point"?: unknown;
                    "settlement_id"?: number;
                    "source"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "districts_settlement_id_fkey";
                        columns: [
                            "settlement_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "settlements";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "farm_invites": {
                Row: {
                    "accepted_at": string | null;
                    "created_at": string;
                    "email": string;
                    "farm_id": string;
                    "id": string;
                    "invited_by": string;
                    "role": Database["public"]["Enums"]["farm_role"];
                };
                ComputedFields: never;
                Insert: {
                    "accepted_at"?: string | null;
                    "created_at"?: string;
                    "email": string;
                    "farm_id": string;
                    "id"?: string;
                    "invited_by"?: string;
                    "role"?: Database["public"]["Enums"]["farm_role"];
                };
                Update: {
                    "accepted_at"?: string | null;
                    "created_at"?: string;
                    "email"?: string;
                    "farm_id"?: string;
                    "id"?: string;
                    "invited_by"?: string;
                    "role"?: Database["public"]["Enums"]["farm_role"];
                };
                Relationships: [
                    {
                        foreignKeyName: "farm_invites_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "farms";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "farm_invites_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "unplaced_farms";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "farm_members": {
                Row: {
                    "created_at": string;
                    "farm_id": string;
                    "role": Database["public"]["Enums"]["farm_role"];
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "farm_id": string;
                    "role"?: Database["public"]["Enums"]["farm_role"];
                    "user_id": string;
                };
                Update: {
                    "created_at"?: string;
                    "farm_id"?: string;
                    "role"?: Database["public"]["Enums"]["farm_role"];
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "farm_members_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "farms";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "farm_members_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "unplaced_farms";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "farm_private": {
                Row: {
                    "exact_address": string | null;
                    "exact_point": unknown;
                    "farm_id": string;
                    "phone": string | null;
                };
                ComputedFields: never;
                Insert: {
                    "exact_address"?: string | null;
                    "exact_point"?: unknown;
                    "farm_id": string;
                    "phone"?: string | null;
                };
                Update: {
                    "exact_address"?: string | null;
                    "exact_point"?: unknown;
                    "farm_id"?: string;
                    "phone"?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "farm_private_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: true;
                        referencedRelation: "farms";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "farm_private_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: true;
                        referencedRelation: "unplaced_farms";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "farms": {
                Row: {
                    "address_check": string | null;
                    "address_checked_at": string | null;
                    "approved_at": string | null;
                    "approved_by": string | null;
                    "created_at": string;
                    "delivery_radius_km": number | null;
                    "description": string;
                    "district_id": string | null;
                    "hidden_at": string | null;
                    "hidden_by": string | null;
                    "id": string;
                    "market_note": string | null;
                    "name": string;
                    "offers_delivery": boolean;
                    "offers_pickup": boolean;
                    "public_point": unknown;
                    "region_code": string;
                    "review_requested_at": string | null;
                    "sales": Database["public"]["Enums"]["sales_mode"];
                    "settlement": string;
                    "settlement_id": number | null;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "address_check"?: string | null;
                    "address_checked_at"?: string | null;
                    "approved_at"?: string | null;
                    "approved_by"?: string | null;
                    "created_at"?: string;
                    "delivery_radius_km"?: number | null;
                    "description"?: string;
                    "district_id"?: string | null;
                    "hidden_at"?: string | null;
                    "hidden_by"?: string | null;
                    "id"?: string;
                    "market_note"?: string | null;
                    "name": string;
                    "offers_delivery"?: boolean;
                    "offers_pickup"?: boolean;
                    "public_point": unknown;
                    "region_code": string;
                    "review_requested_at"?: string | null;
                    "sales"?: Database["public"]["Enums"]["sales_mode"];
                    "settlement": string;
                    "settlement_id"?: number | null;
                    "updated_at"?: string;
                };
                Update: {
                    "address_check"?: string | null;
                    "address_checked_at"?: string | null;
                    "approved_at"?: string | null;
                    "approved_by"?: string | null;
                    "created_at"?: string;
                    "delivery_radius_km"?: number | null;
                    "description"?: string;
                    "district_id"?: string | null;
                    "hidden_at"?: string | null;
                    "hidden_by"?: string | null;
                    "id"?: string;
                    "market_note"?: string | null;
                    "name"?: string;
                    "offers_delivery"?: boolean;
                    "offers_pickup"?: boolean;
                    "public_point"?: unknown;
                    "region_code"?: string;
                    "review_requested_at"?: string | null;
                    "sales"?: Database["public"]["Enums"]["sales_mode"];
                    "settlement"?: string;
                    "settlement_id"?: number | null;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "farms_district_id_fkey";
                        columns: [
                            "district_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "districts";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "farms_settlement_id_fkey";
                        columns: [
                            "settlement_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "settlements";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "favourites": {
                Row: {
                    "created_at": string;
                    "listing_id": string;
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "listing_id": string;
                    "user_id": string;
                };
                Update: {
                    "created_at"?: string;
                    "listing_id"?: string;
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "favourites_listing_id_fkey";
                        columns: [
                            "listing_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "listings";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "listing_photos": {
                Row: {
                    "credit": string | null;
                    "id": string;
                    "listing_id": string;
                    "sort": number;
                    "storage_path": string;
                };
                ComputedFields: never;
                Insert: {
                    "credit"?: string | null;
                    "id"?: string;
                    "listing_id": string;
                    "sort"?: number;
                    "storage_path": string;
                };
                Update: {
                    "credit"?: string | null;
                    "id"?: string;
                    "listing_id"?: string;
                    "sort"?: number;
                    "storage_path"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "listing_photos_listing_id_fkey";
                        columns: [
                            "listing_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "listings";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "listings": {
                Row: {
                    "availability": Database["public"]["Enums"]["listing_availability"];
                    "category_id": number;
                    "confirmed_at": string;
                    "created_at": string;
                    "description": string;
                    "farm_id": string;
                    "id": string;
                    "min_quantity": number;
                    "offers_delivery": boolean;
                    "price_cents": number;
                    "title": string;
                    "unit": string;
                    "updated_at": string;
                    "wholesale": boolean;
                    "listing_is_public": boolean | null;
                };
                ComputedFields: "listing_is_public";
                Insert: {
                    "availability"?: Database["public"]["Enums"]["listing_availability"];
                    "category_id": number;
                    "confirmed_at"?: string;
                    "created_at"?: string;
                    "description"?: string;
                    "farm_id": string;
                    "id"?: string;
                    "min_quantity"?: number;
                    "offers_delivery"?: boolean;
                    "price_cents": number;
                    "title": string;
                    "unit": string;
                    "updated_at"?: string;
                    "wholesale"?: boolean;
                };
                Update: {
                    "availability"?: Database["public"]["Enums"]["listing_availability"];
                    "category_id"?: number;
                    "confirmed_at"?: string;
                    "created_at"?: string;
                    "description"?: string;
                    "farm_id"?: string;
                    "id"?: string;
                    "min_quantity"?: number;
                    "offers_delivery"?: boolean;
                    "price_cents"?: number;
                    "title"?: string;
                    "unit"?: string;
                    "updated_at"?: string;
                    "wholesale"?: boolean;
                };
                Relationships: [
                    {
                        foreignKeyName: "listings_category_id_fkey";
                        columns: [
                            "category_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "categories";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "listings_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "farms";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "listings_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "unplaced_farms";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "notifications": {
                Row: {
                    "body": string;
                    "created_at": string;
                    "id": number;
                    "kind": string;
                    "listing_id": string | null;
                    "read_at": string | null;
                    "request_id": string | null;
                    "sent_at": string | null;
                    "title": string;
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "body"?: string;
                    "created_at"?: string;
                    "id"?: never;
                    "kind": string;
                    "listing_id"?: string | null;
                    "read_at"?: string | null;
                    "request_id"?: string | null;
                    "sent_at"?: string | null;
                    "title": string;
                    "user_id": string;
                };
                Update: {
                    "body"?: string;
                    "created_at"?: string;
                    "id"?: never;
                    "kind"?: string;
                    "listing_id"?: string | null;
                    "read_at"?: string | null;
                    "request_id"?: string | null;
                    "sent_at"?: string | null;
                    "title"?: string;
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "notifications_listing_id_fkey";
                        columns: [
                            "listing_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "listings";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "notifications_request_id_fkey";
                        columns: [
                            "request_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "requests";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "profiles": {
                Row: {
                    "avatar_path": string | null;
                    "created_at": string;
                    "display_name": string;
                    "id": string;
                };
                ComputedFields: never;
                Insert: {
                    "avatar_path"?: string | null;
                    "created_at"?: string;
                    "display_name"?: string;
                    "id": string;
                };
                Update: {
                    "avatar_path"?: string | null;
                    "created_at"?: string;
                    "display_name"?: string;
                    "id"?: string;
                };
                Relationships: [
                ];
            };
            "push_tokens": {
                Row: {
                    "expo_token": string;
                    "platform": string;
                    "updated_at": string;
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "expo_token": string;
                    "platform": string;
                    "updated_at"?: string;
                    "user_id": string;
                };
                Update: {
                    "expo_token"?: string;
                    "platform"?: string;
                    "updated_at"?: string;
                    "user_id"?: string;
                };
                Relationships: [
                ];
            };
            "reports": {
                Row: {
                    "created_at": string;
                    "id": string;
                    "reason": string;
                    "reporter_id": string;
                    "target_id": string;
                    "target_type": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "id"?: string;
                    "reason": string;
                    "reporter_id": string;
                    "target_id": string;
                    "target_type": string;
                };
                Update: {
                    "created_at"?: string;
                    "id"?: string;
                    "reason"?: string;
                    "reporter_id"?: string;
                    "target_id"?: string;
                    "target_type"?: string;
                };
                Relationships: [
                ];
            };
            "request_items": {
                Row: {
                    "id": string;
                    "listing_id": string | null;
                    "price_cents": number;
                    "proposed_price_cents": number | null;
                    "proposed_quantity": number | null;
                    "quantity": number;
                    "request_id": string;
                    "sort": number;
                    "title": string;
                    "unit": string;
                };
                ComputedFields: never;
                Insert: {
                    "id"?: string;
                    "listing_id"?: string | null;
                    "price_cents": number;
                    "proposed_price_cents"?: number | null;
                    "proposed_quantity"?: number | null;
                    "quantity": number;
                    "request_id": string;
                    "sort"?: number;
                    "title": string;
                    "unit": string;
                };
                Update: {
                    "id"?: string;
                    "listing_id"?: string | null;
                    "price_cents"?: number;
                    "proposed_price_cents"?: number | null;
                    "proposed_quantity"?: number | null;
                    "quantity"?: number;
                    "request_id"?: string;
                    "sort"?: number;
                    "title"?: string;
                    "unit"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "request_items_listing_id_fkey";
                        columns: [
                            "listing_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "listings";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "request_items_request_id_fkey";
                        columns: [
                            "request_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "requests";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "request_messages": {
                Row: {
                    "body": string;
                    "created_at": string;
                    "id": number;
                    "request_id": string;
                    "sender_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "body": string;
                    "created_at"?: string;
                    "id"?: never;
                    "request_id": string;
                    "sender_id": string;
                };
                Update: {
                    "body"?: string;
                    "created_at"?: string;
                    "id"?: never;
                    "request_id"?: string;
                    "sender_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "request_messages_request_id_fkey";
                        columns: [
                            "request_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "requests";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "requests": {
                Row: {
                    "buyer_id": string;
                    "cancel_reason": string | null;
                    "created_at": string;
                    "farm_id": string;
                    "fulfilment": Database["public"]["Enums"]["fulfilment"];
                    "id": string;
                    "listing_id": string | null;
                    "note": string | null;
                    "preferred_time": string | null;
                    "proposed_time": string | null;
                    "quantity": number | null;
                    "reminded_at": string | null;
                    "status": Database["public"]["Enums"]["request_status"];
                    "updated_at": string;
                    "waiting_since": string;
                };
                ComputedFields: never;
                Insert: {
                    "buyer_id": string;
                    "cancel_reason"?: string | null;
                    "created_at"?: string;
                    "farm_id": string;
                    "fulfilment": Database["public"]["Enums"]["fulfilment"];
                    "id"?: string;
                    "listing_id"?: string | null;
                    "note"?: string | null;
                    "preferred_time"?: string | null;
                    "proposed_time"?: string | null;
                    "quantity"?: number | null;
                    "reminded_at"?: string | null;
                    "status"?: Database["public"]["Enums"]["request_status"];
                    "updated_at"?: string;
                    "waiting_since"?: string;
                };
                Update: {
                    "buyer_id"?: string;
                    "cancel_reason"?: string | null;
                    "created_at"?: string;
                    "farm_id"?: string;
                    "fulfilment"?: Database["public"]["Enums"]["fulfilment"];
                    "id"?: string;
                    "listing_id"?: string | null;
                    "note"?: string | null;
                    "preferred_time"?: string | null;
                    "proposed_time"?: string | null;
                    "quantity"?: number | null;
                    "reminded_at"?: string | null;
                    "status"?: Database["public"]["Enums"]["request_status"];
                    "updated_at"?: string;
                    "waiting_since"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "requests_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "farms";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "requests_farm_id_fkey";
                        columns: [
                            "farm_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "unplaced_farms";
                        referencedColumns: [
                            "id"
                        ];
                    },
                    {
                        foreignKeyName: "requests_listing_id_fkey";
                        columns: [
                            "listing_id"
                        ];
                        isOneToOne: false;
                        referencedRelation: "listings";
                        referencedColumns: [
                            "id"
                        ];
                    }
                ];
            };
            "settlements": {
                Row: {
                    "id": number;
                    "is_town": boolean;
                    "municipality": string;
                    "name": string;
                    "point": unknown;
                    "region_code": string;
                };
                ComputedFields: never;
                Insert: {
                    "id": number;
                    "is_town"?: boolean;
                    "municipality": string;
                    "name": string;
                    "point": unknown;
                    "region_code": string;
                };
                Update: {
                    "id"?: number;
                    "is_town"?: boolean;
                    "municipality"?: string;
                    "name"?: string;
                    "point"?: unknown;
                    "region_code"?: string;
                };
                Relationships: [
                ];
            };
            "team_members": {
                Row: {
                    "created_at": string;
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "user_id": string;
                };
                Update: {
                    "created_at"?: string;
                    "user_id"?: string;
                };
                Relationships: [
                ];
            };
        };
        Views: {
            "unplaced_farms": {
                Row: {
                    "id": string;
                    "name": string;
                    "region_code": string;
                    "settlement": string;
                };
                ComputedFields: never;
                Insert: {
                    "id"?: string | null;
                    "name"?: string | null;
                    "region_code"?: string | null;
                    "settlement"?: string | null;
                };
                Update: {
                    "id"?: string | null;
                    "name"?: string | null;
                    "region_code"?: string | null;
                    "settlement"?: string | null;
                };
                Relationships: [
                ];
            };
        };
        Functions: {
            "accept_farm_invite": {
                Args: {
                    "invite_id": string;
                };
                Returns: string;
            };
            "approve_farm": {
                Args: {
                    "approve": boolean;
                    "fid": string;
                };
                Returns: undefined;
            };
            "block_request_party": {
                Args: {
                    "rid": string;
                };
                Returns: undefined;
            };
            "delete_my_account": {
                Args: Record<PropertyKey, never>;
                Returns: undefined;
            };
            "farm_contact": {
                Args: {
                    "fid": string;
                };
                Returns: {
                    "exact_address": string;
                    "lat": number;
                    "lng": number;
                    "phone": string;
                }[];
            };
            "farms_deleted_with_me": {
                Args: Record<PropertyKey, never>;
                Returns: string[];
            };
            "hide_farm": {
                Args: {
                    "fid": string;
                    "hide": boolean;
                };
                Returns: undefined;
            };
            "is_team_member": {
                Args: Record<PropertyKey, never>;
                Returns: boolean;
            };
            "listing_is_public": {
                Args: {
                    "l": Omit<Database["public"]["Tables"]["listings"]["Row"], Database["public"]["Tables"]["listings"]["ComputedFields"]>;
                };
                Returns: boolean;
            };
            "nearest_settlements": {
                Args: {
                    "lat": number;
                    "lng": number;
                };
                Returns: {
                    "id": number;
                    "is_town": boolean;
                    "municipality": string;
                    "name": string;
                    "point": unknown;
                    "region_code": string;
                }[];
                SetofOptions: {
                    from: "*";
                    to: "settlements";
                    isOneToOne: false;
                    isSetofReturn: true;
                };
            };
            "search_listings": {
                Args: {
                    "p_category_id"?: number;
                    "p_lat"?: number;
                    "p_lng"?: number;
                    "p_max_lat"?: number;
                    "p_max_lng"?: number;
                    "p_min_lat"?: number;
                    "p_min_lng"?: number;
                    "p_query"?: string;
                    "p_radius_km"?: number;
                    "p_region"?: string;
                    "p_wholesale"?: boolean;
                };
                Returns: {
                    "availability": Database["public"]["Enums"]["listing_availability"];
                    "category_id": number;
                    "confirmed_at": string;
                    "distance_m": number;
                    "farm_id": string;
                    "farm_name": string;
                    "lat": number;
                    "listing_id": string;
                    "lng": number;
                    "min_quantity": number;
                    "offers_delivery": boolean;
                    "price_cents": number;
                    "region_code": string;
                    "settlement": string;
                    "title": string;
                    "unit": string;
                    "wholesale": boolean;
                }[];
            };
            "search_settlements": {
                Args: {
                    "q": string;
                };
                Returns: {
                    "id": number;
                    "is_town": boolean;
                    "municipality": string;
                    "name": string;
                    "point": unknown;
                    "region_code": string;
                }[];
                SetofOptions: {
                    from: "*";
                    to: "settlements";
                    isOneToOne: false;
                    isSetofReturn: true;
                };
            };
            "send_request": {
                Args: {
                    "fulfilment": Database["public"]["Enums"]["fulfilment"];
                    "items": Json;
                    "note"?: string;
                    "preferred_time"?: string;
                };
                Returns: string;
            };
            "share_farm_contact": {
                Args: {
                    "rid": string;
                    "what": string;
                };
                Returns: number;
            };
        };
        Enums: {
            "farm_role": "owner" | "member";
            "fulfilment": "pickup" | "market" | "delivery";
            "listing_availability": "available" | "sold_out" | "seasonal" | "paused";
            "request_status": "pending" | "accepted" | "declined" | "changed" | "completed" | "cancelled" | "expired";
            "sales_mode": "retail" | "wholesale" | "both";
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};
type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];
export type Tables<DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"]) : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
    Row: infer R;
} ? R : never : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
    Row: infer R;
} ? R : never : never;
export type TablesInsert<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I;
} ? I : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I;
} ? I : never : never;
export type TablesUpdate<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U;
} ? U : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U;
} ? U : never : never;
export type Enums<DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | {
    schema: keyof DatabaseWithoutInternals;
}, EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"] : never = never> = DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName] : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions] : never;
export type CompositeTypes<PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | {
    schema: keyof DatabaseWithoutInternals;
}, CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"] : never = never> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName] : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions] : never;
export const Constants = {
    "public": {
        Enums: {
            "farm_role": ["owner", "member"],
            "fulfilment": ["pickup", "market", "delivery"],
            "listing_availability": ["available", "sold_out", "seasonal", "paused"],
            "request_status": ["pending", "accepted", "declined", "changed", "completed", "cancelled", "expired"],
            "sales_mode": ["retail", "wholesale", "both"]
        }
    }
} as const;
