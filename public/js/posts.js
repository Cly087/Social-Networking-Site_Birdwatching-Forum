class PostFeed {
    constructor() {
        this.postForm = document.getElementById('post-form');
        this.postBody = document.getElementById('post-body');
        this.postBodyCount = document.getElementById('post-body-count');
        this.postStatus = document.getElementById('post-status');
        this.browseStatus = document.getElementById('browse-status');
        this.postList = document.querySelector('#browse .feed');
        this.postTemplate = document.getElementById('post-template');
        this.postSearchForm = document.getElementById('search-form');
        this.postSearchInput = document.getElementById('search-input');
        this.signedOutMessage = document.getElementById('browse-signed-out');
        this.feedSignedOutMessage = document.getElementById('feed-signed-out');
        this.feedEmptyState = document.getElementById('feed-empty-state');
        this.postResults = document.getElementById('post-search-results');
        this.userSearchSection = document.getElementById('user-search-results-section');
        this.userSearchStatus = document.getElementById('user-search-status');
        this.userSearchResults = document.getElementById('user-search-results');
        this.isLoggedIn = false;

        this.bindEvents();
    }

    updatePostBodyCount() {
        this.postBodyCount.textContent = `${this.postBody.value.length} / ${this.postBody.maxLength}`;
    }

    renderPosts(posts, query = '') {
        const fragment = document.createDocumentFragment();

        for (const post of posts) {
            const postElement = this.postTemplate.content.firstElementChild.cloneNode(true);

            const author = postElement.querySelector('header a');
            const time = postElement.querySelector('time');
            const title = postElement.querySelector('h2 a');
            const body = postElement.querySelector('.post-body');

            const createdAt = new Date(post.createdAt);
            const timestamp = createdAt.getTime();
            const isInvalidDate = Number.isNaN(timestamp);

            author.textContent = post.author?.name || post.author?.username || 'Unknown birder';
            author.removeAttribute('href');

            if (isInvalidDate) {
                time.textContent = '';
            } else {
                const formattedDate = createdAt.toLocaleString();
                time.textContent = '· ' + formattedDate;
            }

            if (!isInvalidDate) {
                time.dateTime = createdAt.toISOString();
            }

            title.textContent = post.title;
            title.removeAttribute('href');
            body.textContent = post.body;
            postElement.dataset.contentId = post.id;
            fragment.append(postElement);
        }

        this.postList.replaceChildren(fragment);
        if (posts.length) {
            this.browseStatus.textContent = '';
        } else {
            this.browseStatus.textContent = query
                ? 'No posts matched your search.'
                : 'No posts yet. Be the first to share a sighting!';
        }
    }

    async loadPosts(query = '') {
        this.browseStatus.textContent = '';
        this.browseStatus.className = 'form-status';

        try {
            const searchParams = new URLSearchParams();
            if (query) searchParams.set('q', query);
            const queryString = searchParams.toString();
            const response = await fetch(`/M01088472/contents${queryString ? `?${queryString}` : ''}`);
            const result = await response.json();

            if (!response.ok || result.error) {
                this.postList.replaceChildren();
                this.browseStatus.textContent = result.message || 'Posts could not be loaded.';
                this.browseStatus.classList.add('error');
                return;
            }

            this.browseStatus.classList.remove('error');
            this.renderPosts(result.contents, query);
        } catch (error) {
            console.error('Post loading failed:', error);
            this.postList.replaceChildren();
            this.browseStatus.textContent = 'Could not load posts. Please try again.';
            this.browseStatus.classList.add('error');
        }
    }

    renderUsers(users) {
        const fragment = document.createDocumentFragment();

        for (const user of users) {
            const item = document.createElement('li');
            const username = document.createElement('strong');
            username.textContent = user.username ? `@${user.username}` : 'Birder';
            item.append(username);

            if (user.name) {
                const name = document.createElement('span');
                name.textContent = ` — ${user.name}`;
                item.append(name);
            }

            fragment.append(item);
        }

        this.userSearchResults.replaceChildren(fragment);
    }

    async searchUsers(query) {
        this.userSearchSection.classList.remove('hidden');
        this.userSearchStatus.textContent = 'Searching people...';
        this.userSearchStatus.className = 'form-status';
        this.userSearchResults.replaceChildren();

        try {
            const searchParams = new URLSearchParams({ q: query });
            const response = await fetch(`/M01088472/users?${searchParams}`);
            const result = await response.json();

            if (!response.ok || result.error) {
                this.userSearchStatus.textContent = result.message || 'Users could not be searched.';
                this.userSearchStatus.classList.add('error');
                return;
            }

            this.renderUsers(result.users);
            this.userSearchStatus.textContent = result.users.length
                ? `${result.users.length} user${result.users.length === 1 ? '' : 's'} found.`
                : 'No users matched your search.';
        } catch (error) {
            console.error('User search failed:', error);
            this.userSearchStatus.textContent = 'Could not search users. Please try again.';
            this.userSearchStatus.classList.add('error');
        }
    }

    async search(query) {
        const userSearch = query
            ? this.searchUsers(query)
            : Promise.resolve();

        if (!query) {
            this.userSearchSection.classList.add('hidden');
            this.userSearchStatus.textContent = '';
            this.userSearchResults.replaceChildren();
        }

        if (!this.isLoggedIn) {
            await userSearch;
            this.postList.replaceChildren();
            return;
        }

        await Promise.all([userSearch, this.loadPosts(query)]);
    }

    bindEvents() {
        this.postBody.addEventListener('input', () => this.updatePostBodyCount());

        window.addEventListener('authstatechange', (e) => {
            this.isLoggedIn = e.detail.loggedIn;
            this.signedOutMessage.classList.toggle('hidden', this.isLoggedIn);
            this.feedSignedOutMessage.classList.toggle('hidden', this.isLoggedIn);
            this.feedEmptyState.classList.toggle('hidden', !this.isLoggedIn);
            this.postResults.classList.toggle('hidden', !this.isLoggedIn);

            if (e.detail.loggedIn) {
                this.loadPosts(this.postSearchInput.value.trim());
            } else {
                this.postList.replaceChildren();
                this.browseStatus.textContent = '';
                this.browseStatus.className = 'form-status';
            }
        });

        this.postSearchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const query = this.postSearchInput.value.trim();

            if (window.location.pathname !== '/M01088472') {
                window.navigateToRoute('browse');
            }
            this.search(query);
        });

        this.postForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitButton = this.postForm.querySelector('button[type="submit"]');
            const data = Object.fromEntries(new FormData(this.postForm).entries());

            this.postStatus.textContent = '';
            this.postStatus.className = 'form-status';
            submitButton.disabled = true;

            try {
                const response = await fetch('/M01088472/contents', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await response.json();

                if (!response.ok || result.error) {
                    this.postStatus.textContent = result.message || 'Post could not be published.';
                    this.postStatus.classList.add('error');
                    return;
                }

                this.postForm.reset();
                this.updatePostBodyCount();
                this.postStatus.textContent = result.message || 'Post published successfully.';
                this.postStatus.classList.add('success');
                await this.loadPosts();
            } catch (error) {
                console.error('Post submission failed:', error);
                this.postStatus.textContent = 'Could not reach the server. Please try again.';
                this.postStatus.classList.add('error');
            } finally {
                submitButton.disabled = false;
            }
        });
    }
}

const postFeed = new PostFeed();