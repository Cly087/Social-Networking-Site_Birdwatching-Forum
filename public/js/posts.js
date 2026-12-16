class PostFeed {
    constructor() {
        this.postForm = document.getElementById('post-form');
        this.postBody = document.getElementById('post-body');
        this.postBodyCount = document.getElementById('post-body-count');
        this.postStatus = document.getElementById('post-status');
        this.browseStatus = document.getElementById('browse-status');
        this.postList = document.querySelector('#browse .feed');
        this.postTemplate = document.getElementById('post-template');

        this.bindEvents();
    }

    updatePostBodyCount() {
        this.postBodyCount.textContent = `${this.postBody.value.length} / ${this.postBody.maxLength}`;
    }

    renderPosts(posts) {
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
            this.browseStatus.textContent = 'No posts yet. Be the first to share a sighting!';
        }
    }

    async loadPosts() {
        this.browseStatus.textContent = '';

        try {
            const response = await fetch('/M01088472/contents');
            const result = await response.json();

            if (!response.ok || result.error) {
                this.postList.replaceChildren();
                this.browseStatus.textContent = result.message || 'Posts could not be loaded.';
                this.browseStatus.classList.add('error');
                return;
            }

            this.browseStatus.classList.remove('error');
            this.renderPosts(result.contents);
        } catch (error) {
            console.error('Post loading failed:', error);
            this.postList.replaceChildren();
            this.browseStatus.textContent = 'Could not load posts. Please try again.';
            this.browseStatus.classList.add('error');
        }
    }

    bindEvents() {
        this.postBody.addEventListener('input', () => this.updatePostBodyCount());

        window.addEventListener('authstatechange', (e) => {
            if (e.detail.loggedIn) {
                this.loadPosts();
            } else {
                this.postList.replaceChildren();
                this.browseStatus.textContent = 'Sign in to view posts.';
                this.browseStatus.classList.remove('error');
            }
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