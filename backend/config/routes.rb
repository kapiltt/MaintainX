Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      get "health", to: "health#show"

      namespace :auth do
        post "register"
        post "login"
        delete "logout"
        post "refresh"
        get "me"
      end

      resources :organizations, only: %i[index show create update] do
        get "members", to: "organization_memberships#index"
        post "members", to: "organization_memberships#create"
        patch "members/:membership_id", to: "organization_memberships#update"

        resources :expense_categories, only: %i[index create]
        resources :notifications, only: %i[index] do
          member do
            patch "mark_read"
          end
        end

        resources :buildings, only: %i[index show create update] do
          get "structure", to: "building_structures#show"
          post "regions", to: "building_structures#create_region"
          delete "regions/:id", to: "building_structures#destroy_region"
          post "wings", to: "building_structures#create_wing"
          delete "wings/:id", to: "building_structures#destroy_wing"
          post "floors", to: "building_structures#create_floor"
          delete "floors/:id", to: "building_structures#destroy_floor"

          resources :units, only: %i[index show create update destroy]

          resources :expenses, only: %i[index show create update] do
            collection do
              post "preview"
            end
            member do
              post "publish"
              post "revise"
            end
          end

          resources :invoices, only: %i[index show create] do
            collection do
              post "generate_from_expense"
            end
            member do
              post "void"
            end
            resources :payments, only: %i[create]
          end

          resources :payments, only: %i[index] do
            member do
              post "verify"
              post "reject"
              post "reverse"
            end
          end

          resources :maintenance_requests, only: %i[index create update] do
            member do
              post "assign"
            end
          end

          get "reports/financial_summary", to: "reports#financial_summary"

          get "members", to: "building_memberships#index"
          post "members", to: "building_memberships#create"
          delete "members/:id", to: "building_memberships#destroy"
        end
      end
    end
  end
end
